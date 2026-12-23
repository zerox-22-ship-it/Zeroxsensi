const express=require('express'); const passport=require('passport'); const r=express.Router();
const use=(name,opts)=>(req,res,next)=>{ if(!passport._strategy(name)) return res.redirect('/?login=unavailable'); return passport.authenticate(name,opts)(req,res,next); };
r.get('/google', use('google',{scope:['profile','email']})); r.get('/google/callback', use('google',{failureRedirect:'/?login=failed'}), (req,res)=>res.redirect('/dashboard'));
r.get('/discord', use('discord')); r.get('/discord/callback', use('discord',{failureRedirect:'/?login=failed'}), (req,res)=>res.redirect('/dashboard'));
r.get('/logout',(req,res)=>{req.logout(()=>res.redirect('/'));}); r.get('/user',(req,res)=>res.json(req.user||null)); module.exports=r;
