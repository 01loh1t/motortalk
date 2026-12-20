// This file fetches the next upcoming race and its weather for each of the three series (WEC, F1 and MotoGP),
// and caches the results in MongoDB's raceweekend collection.

// It runs once on server startup (backend/server.js) and not on every page load since race schedules only change occasionally,
// there is no need to hit these third party APIs constantly

// F1 data comes from Jolpica (free, no API key).
// WEC and MotoGP data both come from Blacktop (needs an API key).
// Weather for all three comes from OpenWeatherMap (needs an API key).

import { database } from './db.js';
import { circuitCoordinates } from './data/circuitCoordinates.js';

// Each series is handled separately, so one failing API (or a missing key) does not stop the others.
// If the current season has no races left (e.g. in December), next season's calendar is checked instead.

// formats a race start into "HH:MM UTC", or returns the fallback text when no time is known
function formatRaceTime(dateTime, fallback){
    return dateTime ? new Date(dateTime).toUTCString().slice(17, 22) + ' UTC' : fallback;
}

// returns "24°C, overcast clouds" for a location, or a fallback if there is no key or the request fails
async function fetchWeather(lat, lon){
    if(!process.env.WEATHER_API_KEY) return 'Weather unavailable';
    try{
        const weatherResponse = await fetch(`https://api.openweathermap.org/data/2.5/weather?lat=${lat}&lon=${lon}&appid=${process.env.WEATHER_API_KEY}&units=metric`);
        const weatherData = await weatherResponse.json();
        return `${Math.round(weatherData.main.temp)}°C, ${weatherData.weather[0].description}`;
    }catch(error){
        return 'Weather unavailable';
    }
}

// saves one series' next race into the raceweekend collection
// upsert creates the document on the first run, and updates it on every run after
async function storeRace(series, race){
    await database.collection('raceweekend').updateOne(
        { series: series },
        { $set: { series: series, ...race, updatedAt: new Date() } },
        { upsert: true }
    );
    console.log(`${series} race data stored successfully`);
}

// only races that have not happened yet are considered, then sorted so the very next one is first
// a plain .find() was tried originally but that just grabs the first match in whatever order the API returns them,
// which is not necessarily the soonest.
function pickNextRace(races, getDate, isScheduled = () => true){
    const today = new Date();
    return races
        .filter(race => new Date(getDate(race)) > today && isScheduled(race))
        .sort((a, b) => new Date(getDate(a)) - new Date(getDate(b)))[0];
}

// F1 data comes from Jolpica (free, no API key needed)
async function fetchF1(){
    const year = new Date().getFullYear();
    let nextF1Race;
    for(const season of [year, year + 1]){
        const f1Response = await fetch(`https://api.jolpi.ca/ergast/f1/${season}/races/?format=json`);
        const f1Data = await f1Response.json();
        nextF1Race = pickNextRace(f1Data.MRData.RaceTable.Races, race => race.date);
        if(nextF1Race) break;
    }
    if(!nextF1Race){
        console.log(`F1: no upcoming races published for ${year} or ${year + 1} yet (off-season)`);
        return;
    }

    // Jolpica returns coordinates directly, so circuitCoordinates.js is not needed here
    const location = nextF1Race.Circuit.Location;
    await storeRace('F1', {
        raceName: nextF1Race.raceName,
        circuit: nextF1Race.Circuit.circuitName,
        location: `${location.locality}, ${location.country}`,
        date: nextF1Race.date,
        time: nextF1Race.time ? formatRaceTime(`${nextF1Race.date}T${nextF1Race.time}`) : 'TBC',
        weather: await fetchWeather(location.lat, location.long)
    });
}

// WEC and MotoGP both come from Blacktop (needs an API key), so they share this function
// apiPath is 'wec' or 'moto-gp'
async function fetchBlacktopSeries(series, apiPath){
    if(!process.env.BLACKTOP_API_KEY){
        console.log(`${series} race data skipped: no BLACKTOP_API_KEY set`);
        return;
    }

    const year = new Date().getFullYear();
    let nextRace;
    for(const season of [year, year + 1]){
        const response = await fetch(`https://api.ocblacktop.com/v1/${apiPath}/events?season=${season}`, {
            headers: { 'x-api-key': process.env.BLACKTOP_API_KEY }
        });
        const data = await response.json();
        // Blacktop marks race weekends with a "scheduled" status, which filters out completed ones on top of the date check
        nextRace = pickNextRace(data.data || [], race => race.dateStart, race => race.status === 'scheduled');
        if(nextRace) break;
    }
    if(!nextRace){
        console.log(`${series}: no upcoming races published for ${year} or ${year + 1} yet (off-season)`);
        return;
    }

    // Blacktop does not return coordinates, so the circuit name is looked up in backend/data/circuitCoordinates.js
    // {0,0} is a safe fallback if a circuit name is ever missing from that table
    const circuitName = nextRace.location.name;
    const coords = circuitCoordinates[circuitName] || { lat: 0, lon: 0 };

    // A race weekend has many sessions such as practice, qualifying and the actual race
    // This finds the race session specifically so the sidebar shows the right start time
    const raceSession = nextRace.schedule && nextRace.schedule.find(session =>
        session.type === 'race' || session.name.toLowerCase().includes('race')
    );

    await storeRace(series, {
        raceName: nextRace.name,
        circuit: circuitName,
        location: `${nextRace.location.city}, ${nextRace.location.country.name}`,
        date: nextRace.dateStart,
        time: formatRaceTime(raceSession && raceSession.startTime, `Check official ${series} calendar`),
        weather: await fetchWeather(coords.lat, coords.lon)
    });
}

async function fetchAndStoreRaceData(){
    const jobs = [
        ['F1', fetchF1],
        ['WEC', () => fetchBlacktopSeries('WEC', 'wec')],
        ['MotoGP', () => fetchBlacktopSeries('MotoGP', 'moto-gp')]
    ];
    for(const [series, job] of jobs){
        try{
            await job();
        }catch(error){
            console.error(`Error fetching ${series} race data:`, error.message);
        }
    }
}

export { fetchAndStoreRaceData };
