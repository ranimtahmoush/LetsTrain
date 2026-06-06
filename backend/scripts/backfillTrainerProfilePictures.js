const mongoose = require('mongoose');
require('dotenv').config();

const User = require('../models/User');
const Trainer = require('../models/Trainer');
const { resolveProfilePicture } = require('../utils/profilePicture');

async function run() {
  try {
    await mongoose.connect(process.env.MONGO_URI || 'mongodb://localhost:27017/letstrain');

    const trainers = await Trainer.find().populate('user', 'name email profilePicture');
    let trainerUpdates = 0;
    let userUpdates = 0;

    for (const trainer of trainers) {
      const userPicture = trainer.user?.profilePicture || '';
      const trainerPicture = trainer.profilePicture || '';
      const name = trainer.user?.name || 'Trainer';
      const resolvedPicture = resolveProfilePicture({ trainerPicture, userPicture, name });

      if (trainer.profilePicture !== resolvedPicture) {
        trainer.profilePicture = resolvedPicture;
        await trainer.save();
        trainerUpdates += 1;
      }

      if (trainer.user && trainer.user.profilePicture !== resolvedPicture) {
        await User.findByIdAndUpdate(trainer.user._id, { profilePicture: resolvedPicture });
        userUpdates += 1;
      }
    }

    console.log(`Trainer profile pictures backfilled. Trainer docs updated: ${trainerUpdates}, user docs updated: ${userUpdates}`);
  } catch (err) {
    console.error('Backfill failed:', err);
    process.exitCode = 1;
  } finally {
    await mongoose.disconnect();
  }
}

run();
