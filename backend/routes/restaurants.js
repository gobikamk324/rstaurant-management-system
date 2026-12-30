const router=require('express').Router(),Restaurant=require('../models/Restaurant'),Food=require('../models/Food');
const { requireAuth } = require('../middleware/auth');
router.use(requireAuth);
router.get('/',async(req,res)=>{try{const f={};if(req.query.active==='true'||req.query.active==='false')f.isActive=req.query.active==='true';if(req.query.search)f.$or=['name','city','cuisineType'].map(k=>({[k]:{$regex:req.query.search,$options:'i'}}));res.json(await Restaurant.find(f).sort({createdAt:-1}))}catch(e){res.status(500).json({message:e.message})}});
router.get('/:id',async(req,res)=>{try{const x=await Restaurant.findById(req.params.id);if(!x)return res.status(404).json({message:'Restaurant not found'});res.json(x)}catch(e){res.status(400).json({message:'Invalid ID'})}});
router.post('/',async(req,res)=>{try{res.status(201).json(await Restaurant.create(req.body))}catch(e){res.status(400).json({message:e.message})}});
router.put('/:id',async(req,res)=>{try{const x=await Restaurant.findByIdAndUpdate(req.params.id,req.body,{new:true,runValidators:true});if(!x)return res.status(404).json({message:'Restaurant not found'});res.json(x)}catch(e){res.status(400).json({message:e.message})}});
router.delete('/:id',async(req,res)=>{try{const x=await Restaurant.findByIdAndDelete(req.params.id);if(!x)return res.status(404).json({message:'Restaurant not found'});await Food.deleteMany({restaurant:x._id});res.json({message:'Restaurant and its food items deleted'})}catch(e){res.status(400).json({message:e.message})}});module.exports=router;
