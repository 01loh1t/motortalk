// This file serves the "next race" data that backend/raceData.js already fetched and cached in MongoDB.
// It is mounted at /raceweekend in server.js,
// so this route is actually reached at for e.g GET http://localhost:8080/raceweekend?series=WEC

import express from 'express';
import { database } from '../db.js';

const router = express.Router();

// Returns the cached race data for whichever series was requested.
// Defaults to WEC series if no series is specified since that is the site's default series on first load
router.get('/', async(request, response) => {
    try{
        const series = request.query.series || 'WEC';
        const raceData = await database.collection('raceweekend').findOne({ series: series });
        response.json(raceData);
    } catch(error){
        response.json({success: false, message: 'Race data fetch failed'});
    }
});

export default router;