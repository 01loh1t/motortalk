// This is a lookup table mapping circuit names to their latitude and longitude coordinates.
// It exists because Blacktop API (for WEC/MotoGP) does not return coordinates for its circuits.
// Jolpica (for F1) does not need this table as it returns coordinates for every circuit.
// raceData.js (backend/raceData.js) can then request weather for the correct location from OpenWeatherMap

// Keys are the exact location.name strings each API returns.
const circuitCoordinates = {
    // F1 + shared circuits
    'Bahrain International Circuit': { lat: 26.0325, lon: 50.5106 },
    'Jeddah Corniche Circuit': { lat: 21.6319, lon: 39.1044 },
    'Albert Park Circuit': { lat: -37.8497, lon: 144.9680 },
    'Suzuka Circuit': { lat: 34.8431, lon: 136.5407 },
    'Circuit de Monaco': { lat: 43.7347, lon: 7.4206 },
    'Circuit de Barcelona-Catalunya': { lat: 41.5700, lon: 2.2611 },
    'Circuit Gilles Villeneuve': { lat: 45.5000, lon: -73.5228 },
    'Red Bull Ring': { lat: 47.2197, lon: 14.7647 },
    'Silverstone Circuit': { lat: 52.0786, lon: -1.0169 },
    'Hungaroring': { lat: 47.5789, lon: 19.2486 },
    'Circuit de Spa-Francorchamps': { lat: 50.4372, lon: 5.9714 },
    'Autodromo Nazionale Monza': { lat: 45.6156, lon: 9.2811 },
    'Marina Bay Street Circuit': { lat: 1.2914, lon: 103.8639 },
    'Circuit of The Americas': { lat: 30.1328, lon: -97.6411 },
    'Autodromo Hermanos Rodriguez': { lat: 19.4042, lon: -99.0907 },
    'Autodromo Jose Carlos Pace': { lat: -23.7036, lon: -46.6997 },
    'Las Vegas Strip Circuit': { lat: 36.1147, lon: -115.1728 },
    'Lusail International Circuit': { lat: 25.4900, lon: 51.4536 },
    'Yas Marina Circuit': { lat: 24.4672, lon: 54.6031 },
    'Miami International Autodrome': { lat: 25.9581, lon: -80.2389 },
    'Imola Circuit': { lat: 44.3439, lon: 11.7167 },
    'Imola': { lat: 44.3439, lon: 11.7167 },

    // WEC specific
    'Circuit de la Sarthe': { lat: 47.9567, lon: 0.2078 },
    'Le Mans': { lat: 47.9567, lon: 0.2078 },
    'Fuji Speedway': { lat: 35.3717, lon: 138.9261 },
    'Interlagos': { lat: -23.7036, lon: -46.6997 },

    // MotoGP specific
    'Chang International Circuit': { lat: 15.0720, lon: 102.5220 },
    'Autodromo Internacional Ayrton Senna': { lat: -16.7272, lon: -49.3244 },
    'Circuito de Jerez - Ángel Nieto': { lat: 36.7081, lon: -6.0311 },
    'Le Mans Bugatti Circuit': { lat: 47.9567, lon: 0.2214 },
    'Autodromo Internazionale del Mugello': { lat: 43.9975, lon: 11.3719 },
    'Balaton Park Circuit': { lat: 46.9167, lon: 17.9000 },
    'CREDITAS Autodrom Brno': { lat: 49.2078, lon: 16.5228 },
    'TT Circuit Assen': { lat: 52.9614, lon: 6.5247 },
    'Sachsenring': { lat: 50.7914, lon: 12.6897 },
    'Misano World Circuit Marco Simoncelli': { lat: 43.9650, lon: 12.6833 },
    'Mobility Resort Motegi': { lat: 36.5397, lon: 140.5783 },
    'Pertamina Mandalika Circuit': { lat: -8.8942, lon: 116.2989 },
    'Phillip Island': { lat: -38.5028, lon: 145.2297 },
    'Petronas Sepang International Circuit': { lat: 2.7608, lon: 101.7381 },
    'Autódromo Internacional do Algarve': { lat: 37.2278, lon: -8.6267 },
    'Circuit Ricardo Tormo': { lat: 39.4889, lon: -0.6317 },
    'Autodromo de Goiania': { lat: -16.7272, lon: -49.3244 },
    'Red Bull Ring - Spielberg': { lat: 47.2197, lon: 14.7647 },
    'MotorLand Aragón': { lat: 41.0667, lon: -0.2167 },
};

export { circuitCoordinates };