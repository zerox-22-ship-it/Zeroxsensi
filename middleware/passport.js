const passport = require('passport');
const GoogleStrategy = require('passport-google-oauth20').Strategy;
const DiscordStrategy = require('passport-discord').Strategy;
const User = require('../models/User');
passport.serializeUser((u,done)=>done(null,u.id));
passport.deserializeUser(async (id,done)=>{ if(require('mongoose').connection.readyState!==1) return done(null,false); try{ const u=await User.findById(id); done(null,u);}catch(e){done(e,null);} });
if(process.env.GOOGLE_CLIENT_ID && !process.env.GOOGLE_CLIENT_ID.includes('your_')){
  passport.use(new GoogleStrategy({ clientID: process.env.GOOGLE_CLIENT_ID, clientSecret: process.env.GOOGLE_CLIENT_SECRET, callbackURL: process.env.GOOGLE_CALLBACK_URL }, async (a,b,profile,done)=>{ try{ let user=await User.findOne({googleId:profile.id}); if(!user){ user=await User.create({ googleId:profile.id, email:profile.emails[0].value, username:profile.displayName, avatar:profile.photos[0].value, provider:'google' }); } return done(null,user);}catch(e){return done(e,null);} }));
}
if(process.env.DISCORD_CLIENT_ID && !process.env.DISCORD_CLIENT_ID.includes('your_')){
  passport.use(new DiscordStrategy({ clientID: process.env.DISCORD_CLIENT_ID, clientSecret: process.env.DISCORD_CLIENT_SECRET, callbackURL: process.env.DISCORD_CALLBACK_URL, scope:['identify','email'] }, async (a,b,profile,done)=>{ try{ let user=await User.findOne({discordId:profile.id}); if(!user){ user=await User.create({ discordId:profile.id, email:profile.email, username:profile.username, avatar:`https://cdn.discordapp.com/avatars/${profile.id}/${profile.avatar}.png`, provider:'discord' }); } return done(null,user);}catch(e){return done(e,null);} }));
}
