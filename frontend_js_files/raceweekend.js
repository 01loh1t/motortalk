// This file loads the next race info shown in the sidebar (race name, circuit, date, time, weather).
// The data itself is fetched server-side from third-party APIs and cached in MongoDB by the backend (backend/raceData.js and backend/routes/raceweekend.js)
// This file only reads the already prepared data back from our own /raceweekend route.

// loadRaceWeekend() fetches the next race for the given series and fills in the sidebar
function loadRaceWeekend(series){
    fetch('/raceweekend?series=' + series)
    .then(response => response.json())
    .then(data =>{
        // no data is stored yet for this series (e.g. no API key on the server)
        if(!data || !data.raceName){
            document.getElementById('race-name').textContent = 'Schedule unavailable';
            ['race-circuit', 'race-date', 'race-time', 'race-weather'].forEach(id => document.getElementById(id).textContent = '');
            return;
        }
        document.getElementById('race-name').textContent = data.raceName;
        document.getElementById('race-circuit').textContent = data.circuit;
        document.getElementById('race-date').textContent = data.date;
        document.getElementById('race-time').textContent = data.time;
        document.getElementById('race-weather').textContent = data.weather;
    })
    .catch(error => console.error('Race data error:', error));
}

// the sidebar defaults to WEC on page load
// theme.js will call this again with a different series if the user has a saved preference or changes the dropdown
loadRaceWeekend('WEC');