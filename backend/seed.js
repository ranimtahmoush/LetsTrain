const mongoose = require('mongoose');
const bcrypt = require('bcryptjs');
const User = require('./models/User');
const Trainer = require('./models/Trainer');
const Class = require('./models/Class');
require('dotenv').config();

mongoose.connect(process.env.MONGO_URI || 'mongodb://localhost:27017/letstrain');

const seed = async () => {
  try {
    // Clear existing
    await User.deleteMany();
    await Trainer.deleteMany();
    await Class.deleteMany();

    // Hash password
    const salt = await bcrypt.genSalt(10);
    const hashedPassword = await bcrypt.hash('123456', salt);

    // Create admin user
    const adminPasswordHash = await bcrypt.hash('123456789', salt);
    const admin = new User({
      name: 'Admin',
      email: 'ranimtahmoush@hotmail.com',
      password: adminPasswordHash,
      role: 'admin',
      isAdmin: true,
      location: 'Beirut'
    });
    await admin.save();
    console.log('Admin user created: ranimtahmoush@hotmail.com');

    // Create users and trainers
    const trainersData = [
      {
        user: { name: 'Trainer', email: 'rwt04@mail.aub.edu', password: hashedPassword, role: 'trainer', location: 'Beirut', isAdmin: false },
        trainer: {
          portfolio: [
            'https://images.unsplash.com/photo-1534438327276-14e5300c3a48?w=400&h=300&fit=crop'
          ],
          bio: 'Professional fitness trainer',
          specialties: ['General Training'],
          experience: 5,
          pricePerSession: 50,
          certificates: ['Certified Trainer'],
          profilePicture: 'https://images.unsplash.com/photo-1507003211169-0a1dd7228f2d?w=200&h=200&fit=crop&crop=faces',
          status: 'pending'
        }
      },
      {
        user: { name: 'Layla Mansour', email: 'layla@example.com', password: hashedPassword, role: 'trainer', location: 'Beirut', isAdmin: false },
        trainer: {
          portfolio: [
            'https://images.unsplash.com/photo-1506126613408-eca07ce68773?w=400&h=300&fit=crop'
          ],
          bio: 'Yoga instructor and wellness coach',
          specialties: ['Yoga', 'Meditation', 'Wellness Coaching'],
          experience: 6,
          pricePerSession: 50,
          certificates: ['Registered Yoga Teacher (RYT-200)'],
          profilePicture: 'https://images.unsplash.com/photo-1438761681033-6461ffad8d80?w=200&h=200&fit=crop&crop=faces',
          status: 'pending'
        }
      }
    ];

    for (const data of trainersData) {
      const user = new User(data.user);
      await user.save();

      const trainer = new Trainer({ ...data.trainer, user: user._id });
      await trainer.save();
    }

    // Create a sample client
    const client = new User({ name: 'Roro Yaghele', email: 'roroyaghele@hotmail.com', password: hashedPassword, role: 'client', location: 'Beirut', isAdmin: false });
    await client.save();

    // Collect all trainer user IDs for class creation
    const trainerUsers = await User.find({ role: 'trainer' }).limit(10);

    // Create mock classes
    const mockClasses = [
      {
        trainer: trainerUsers[0]._id, // Ahmed Khalil
        title: 'Strength Training Bootcamp',
        description: 'High-intensity strength training session focusing on compound movements and muscle building.',
        category: 'Strength Training',
        maxParticipants: 12,
        currentParticipants: 8,
        price: 15,
        date: new Date(Date.now() + 2 * 24 * 60 * 60 * 1000), // 2 days from now
        duration: 60,
        location: 'Beirut - Downtown Gym',
        level: 'Intermediate',
        equipment: 'Dumbbells, Barbells, Benches',
        classImage: 'https://images.unsplash.com/photo-1534438327276-14e5300c3a48?w=500&h=300&fit=crop'
      },
      {
        trainer: trainerUsers[1]._id, // Layla Mansour
        title: 'Morning Yoga Flow',
        description: 'Relaxing and energizing yoga session perfect for beginners and all levels.',
        category: 'Yoga',
        maxParticipants: 20,
        currentParticipants: 12,
        price: 12,
        date: new Date(Date.now() + 1 * 24 * 60 * 60 * 1000), // Tomorrow
        duration: 45,
        location: 'Beirut - Wellness Center',
        level: 'All Levels',
        equipment: 'Yoga Mats',
        classImage: 'https://images.unsplash.com/photo-1506126613408-eca07ce68773?w=500&h=300&fit=crop'
      },
      {
        trainer: trainerUsers[0]._id,
        title: 'Advanced Training',
        description: 'Advanced training session for fitness enthusiasts.',
        category: 'Strength Training',
        maxParticipants: 15,
        currentParticipants: 10,
        price: 18,
        date: new Date(Date.now() + 3 * 24 * 60 * 60 * 1000),
        duration: 50,
        location: 'Beirut - Fitness Center',
        level: 'Advanced',
        equipment: 'None',
        classImage: 'https://images.unsplash.com/photo-1583454110118-e80fcf6a6c3f?w=500&h=300&fit=crop'
      },
      {
        trainer: trainerUsers[1]._id,
        title: 'Evening Yoga',
        description: 'Relaxing yoga session for evening practice.',
        category: 'Yoga',
        maxParticipants: 18,
        currentParticipants: 14,
        price: 14,
        date: new Date(Date.now() + 4 * 24 * 60 * 60 * 1000),
        duration: 55,
        location: 'Beirut - Wellness Center',
        level: 'Beginner',
        equipment: 'Yoga Mats',
        classImage: 'https://images.unsplash.com/photo-1506126613408-eca07ce68773?w=500&h=300&fit=crop'
      }
    ];

    // Save classes to database
    for (const classData of mockClasses) {
      const newClass = new Class(classData);
      await newClass.save();
    }

    console.log('Seeded data: 1 admin, 2 trainers, 1 client, 4 classes');
    process.exit();
  } catch (err) {
    console.error(err);
    process.exit(1);
  }
};

seed();