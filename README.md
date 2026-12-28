# Restaurant Management System
Full-stack CRUD starter using React, Node.js, Express, MongoDB/Mongoose and Multer.

## Features
- Restaurant registration, listing, update and delete.
- Food item create, edit, delete and image upload (JPG/PNG/WEBP, max 5 MB).
- Search by food name, description or category; category, price range, availability filters.
- Food items reference a restaurant. Deleting a restaurant also deletes its food records.
- MongoDB indexes for text search and common food filters.

## Requirements
Install Node.js LTS and run MongoDB locally, or use a MongoDB Atlas URI.

## Run on Windows
1. Open terminal in `backend`: `npm install`
2. Copy `.env.example` to `.env`. Set `MONGODB_URI=mongodb://127.0.0.1:27017/restaurant_management` (or your Atlas URI).
3. Run `npm run dev` (API at http://localhost:5000).
4. Open a second terminal in `frontend`: `npm install`
5. Run `npm run dev` and open http://localhost:5173.

## API
Restaurants: `GET/POST /api/restaurants`, `GET/PUT/DELETE /api/restaurants/:id`.
Foods: `GET /api/foods?search=&category=&minPrice=&maxPrice=&available=&restaurant=`, `POST /api/foods`, `PUT/DELETE /api/foods/:id`. Image is sent as multipart field `image`. Categories: `GET /api/foods/categories/list`.

Food image files are stored in `backend/uploads`; MongoDB stores the relative path. This is a learning project; add authentication, authorization, pagination, stronger validation, rate limiting, backups and cloud image storage before production deployment.
