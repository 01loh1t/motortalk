// This file fetches the next upcoming race and its weather for each of the three series (WEC, F1 and MotoGP),
// and caches the results in MongoDB's raceweekend collection.

// It runs once on server startup (backend/server.js) and not on every page load since race schedules only change occasionally,
// there is no need to hit these third party APIs constantly

// F1 data comes from Jolpica (free, no API key).
// WEC and MotoGP data both come from Blacktop (needs an API key).
// Weather for all three comes from OpenWeatherMap (needs an API key).

import { database } from './db.js';
import { circuitCoordinates } from './data/circuitCoordinates.js';

async function fetchAndStoreRaceData(){
    try{
        // F1
        const f1Response = await fetch('https://api.jolpi.ca/ergast/f1/current/races/?format=json');
        const f1Data = await f1Response.json();
        const f1Races = f1Data.MRData.RaceTable.Races;
        const today = new Date();

        // only races that have not happened yet are considered, then sorted so the very next one is first
        // a plain .find() was tried originally but that just grabs the first match in whatever the API returns them, which is not necessarily the soonest.
        const futureF1Races = f1Races.filter(race => new Date(race.date) > today);
        const nextF1Race = futureF1Races.sort((a, b) => new Date(a.date) - new Date(b.date))[0];

        if(nextF1Race){
            // Jolpica returns coordinates directly, so circuitCoordinates.js is not needed here
            const lat = nextF1Race.Circuit.Location.lat;
            const lon = nextF1Race.Circuit.Location.long;

            const weatherResponse = await fetch(`https://api.openweathermap.org/data/2.5/weather?lat=${lat}&lon=${lon}&appid=${process.env.WEATHER_API_KEY}&units=metric`);
            const weatherData = await weatherResponse.json();

            await database.collection('raceweekend').updateOne(
                { series: 'F1' },
                { $set: {
                    series: 'F1',
                    raceName: nextF1Race.raceName,
                    circuit: nextF1Race.Circuit.circuitName,
                    location: `${nextF1Race.Circuit.Location.locality}, ${nextF1Race.Circuit.Location.country}`,
                    date: nextF1Race.date,
                    time: nextF1Race.time ? new Date(`${nextF1Race.date}T${nextF1Race.time}`).toUTCString().slice(17, 22) + ' UTC' : 'TBC',
                    weather: `${Math.round(weatherData.main.temp)}°C, ${weatherData.weather[0].description}`,
                    updatedAt: new Date()
                }},
                { upsert: true } // creates the document on the first run, updates it on every run after
            );
            console.log('F1 race data stored successfully');
        }

        // WEC
        const wecResponse = await fetch('https://api.ocblacktop.com/v1/wec/events?season=2026', {
            headers: { 'x-api-key': process.env.BLACKTOP_API_KEY }
        });
        const wecData = await wecResponse.json();

        // Blacktop marks race weekends with a "scheduled" status
        // this filters out ones that have already completed, on top of the date check
        const futureWECRaces = wecData.data.filter(race =>
            new Date(race.dateStart) > today && race.status === 'scheduled'
        );
        const nextWECRace = futureWECRaces.sort((a, b) => new Date(a.dateStart) - new Date(b.dateStart))[0];

        if(nextWECRace){

            // Blacktop does not return coordinates, so the circuit name is looked up in backend/data/circuitCoordinates.js
            // {0,0} is a safe fallback if a circuit name is ever missing from that table
            const circuitName = nextWECRace.location.name;
            const coords = circuitCoordinates[circuitName] || { lat: 0, lon: 0 };

            // A race weekend has many sessions such as practice, qualifying and actual race
            // This finds the actual race session specifically so the sidebar shows the right start time
            const raceSession = nextWECRace.schedule && nextWECRace.schedule.find(s =>
                s.type === 'race' || s.name.toLowerCase().includes('race')
            );
            const raceTime = raceSession ? new Date(raceSession.startTime).toUTCString().slice(17, 22) + ' UTC' : 'Check official WEC calendar';

            const wecWeatherResponse = await fetch(`https://api.openweathermap.org/data/2.5/weather?lat=${coords.lat}&lon=${coords.lon}&appid=${process.env.WEATHER_API_KEY}&units=metric`);
            const wecWeatherData = await wecWeatherResponse.json();

            await database.collection('raceweekend').updateOne(
                { series: 'WEC' },
                { $set: {
                    series: 'WEC',
                    raceName: nextWECRace.name,
                    circuit: circuitName,
                    location: `${nextWECRace.location.city}, ${nextWECRace.location.country.name}`,
                    date: nextWECRace.dateStart,
                    time: raceTime,
                    weather: `${Math.round(wecWeatherData.main.temp)}°C, ${wecWeatherData.weather[0].description}`,
                    updatedAt: new Date()
                }},
                { upsert: true }
            );
            console.log('WEC race data stored successfully');
        }

        // MotoGP
        // MotoGP follows the same pattern as WEC above since both use the Blacktop API
        const motoGPResponse = await fetch('https://api.ocblacktop.com/v1/moto-gp/events?season=2026', {
            headers: { 'x-api-key': process.env.BLACKTOP_API_KEY }
        });
        const motoGPData = await motoGPResponse.json();
        const futureMotoGPRaces = motoGPData.data.filter(race =>
            new Date(race.dateStart) > today && race.status === 'scheduled'
        );
        const nextMotoGPRace = futureMotoGPRaces.sort((a, b) => new Date(a.dateStart) - new Date(b.dateStart))[0];

        if(nextMotoGPRace){
            const circuitName = nextMotoGPRace.location.name;
            const coords = circuitCoordinates[circuitName] || { lat: 0, lon: 0 };

            const raceSession = nextMotoGPRace.schedule && nextMotoGPRace.schedule.find(s =>
                s.type === 'race' || s.name.toLowerCase().includes('race')
            );
            const raceTime = raceSession ? new Date(raceSession.startTime).toUTCString().slice(17, 22) + ' UTC' : 'Check official MotoGP calendar';

            const motoGPWeatherResponse = await fetch(`https://api.openweathermap.org/data/2.5/weather?lat=${coords.lat}&lon=${coords.lon}&appid=${process.env.WEATHER_API_KEY}&units=metric`);
            const motoGPWeatherData = await motoGPWeatherResponse.json();

            await database.collection('raceweekend').updateOne(
                { series: 'MotoGP' },
                { $set: {
                    series: 'MotoGP',
                    raceName: nextMotoGPRace.name,
                    circuit: circuitName,
                    location: `${nextMotoGPRace.location.city}, ${nextMotoGPRace.location.country.name}`,
                    date: nextMotoGPRace.dateStart,
                    time: raceTime,
                    weather: `${Math.round(motoGPWeatherData.main.temp)}°C, ${motoGPWeatherData.weather[0].description}`,
                    updatedAt: new Date()
                }},
                { upsert: true }
            );
            console.log('MotoGP race data stored successfully');
        }
    }catch(error){
        console.error('Error fetching race data:', error);
    }
}

export { fetchAndStoreRaceData };