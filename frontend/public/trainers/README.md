# Trainer Profile Images

This folder is reserved for trainer profile images and portfolio photos.

## How to Add Trainer Images

### Option 1: Using Local Images (Recommended for production)
1. Add image files to this folder (e.g., `ahmed-khalil.jpg`, `layla-mansour.jpg`)
2. Update the seed.js file to reference them:
   ```javascript
   profilePicture: '/trainers/ahmed-khalil.jpg',
   portfolio: [
     '/trainers/ahmed-khalil-portfolio-1.jpg',
     '/trainers/ahmed-khalil-portfolio-2.jpg'
   ]
   ```

### Option 2: Using External URLs (Current Setup)
Images are fetched from Unsplash or other CDNs. URLs are stored in the database.

## Supported Image Formats
- JPG/JPEG
- PNG
- WebP

## Best Practices
- **Profile Pictures**: 200x200px minimum, square format
- **Portfolio Images**: 400x300px minimum, landscape format
- Optimize images to reduce load time
- Use descriptive filenames (e.g., `ahmed-khalil-deadlift.jpg`)

## Trainer Profile URLs Mapping
- **Ahmed Khalil** - Weight Loss & Strength Training
- **Layla Mansour** - Yoga & Meditation
- **Omar Saad** - Boxing & HIIT
- **Nadia El-Hussein** - Pilates & Rehabilitation
