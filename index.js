import express from "express";
import { createClient } from "redis";
import axios from "axios";

const app = express();
const PORT = 5070;

// Redis client
const redisClient = createClient({
    url: 'redis://localhost:6379'
});

redisClient.on('error', (err) => console.log('Redis Error:', err));

(async () => {
    await redisClient.connect();
    console.log('✅ Connected to Redis');
})();


app.get("/users", async (req,res) => {

    try {

        // 1. Check cache
        const cachedData = await redisClient.get('users');

        if(cachedData) {
            console.log('⚡ Cache HIT');
            return res.json({
                source: 'cache',
                data: JSON.parse(cachedData)
            });
        }

        console.log('🐢 Cache MISS → Fetching from API');

        // 2. Fetch from external API
        const response = await axios.get('https://jsonplaceholder.typicode.com/users');

        // 3. Store in Redis (TTL = 120 seconds)
        await redisClient.setEx('users', 120, JSON.stringify(response.data));

        res.json({
            source: 'api',
            data: response.data
        });
        
    } catch (error) {
        res.status(500).json({ error: 'Something went wrong' });
    }
});


// Simple test route
app.get('/', (req, res) => {
  res.send('Redis + Express is working 🚀');
});


app.listen(PORT, () => {
  console.log(`Server running on http://localhost:${PORT}`);
});