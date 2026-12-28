const express=require('express'),mongoose=require('mongoose'),cors=require('cors'),path=require('path');require('dotenv').config();
const app=express();app.use(cors({origin:process.env.CLIENT_URL||'http://localhost:5173'}));app.use(express.json());app.use('/uploads',express.static(path.join(__dirname,'uploads')));
app.get('/api/health',(_q,s)=>s.json({status:'ok'}));app.use('/api/restaurants',require('./routes/restaurants'));app.use('/api/foods',require('./routes/foods'));
mongoose.connect(process.env.MONGODB_URI||'mongodb://127.0.0.1:27017/restaurant_management').then(()=>app.listen(process.env.PORT||5001,()=>console.log('API running on port '+(process.env.PORT||5001)))).catch(e=>{console.error(e);process.exit(1)});
