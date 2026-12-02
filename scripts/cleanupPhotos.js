// finds the photos in my Cloudinary "wanderspot" folder that no place uses anymore
// (for example photos uploaded in a form that was never saved).
//
// Only shows the list:   node --env-file=.env scripts/cleanupPhotos.js
// Deletes them:          node --env-file=.env scripts/cleanupPhotos.js --delete

const mongoose = require("mongoose");
const cloudinary = require("cloudinary").v2;
const Place = require("../models/Place.model");
const { deletePhotos, getPhotoName } = require("../utils/deletePhotos");

// with --delete it really deletes, without it only shows what it would delete
const reallyDelete = process.argv.includes("--delete");

async function cleanupPhotos() {
  await mongoose.connect(process.env.MONGODB_URI);

  // 1. the names of all the photos that my places use
  const places = await Place.find().select("images");
  const usedNames = [];
  places.forEach((eachPlace) => {
    eachPlace.images.forEach((eachImage) => {
      usedNames.push(getPhotoName(eachImage));
    });
  });

  // 2. all the photos in my Cloudinary folder. Cloudinary sends max 500 at a time, so I ask again with next_cursor
  let allPhotos = [];
  let nextCursor = undefined;
  do {
    const response = await cloudinary.api.resources({
      type: "upload",
      prefix: "wanderspot/",
      max_results: 500,
      next_cursor: nextCursor,
    });
    allPhotos = allPhotos.concat(response.resources);
    nextCursor = response.next_cursor;
  } while (nextCursor);

  // 3. the photos in Cloudinary that no place uses
  const unusedPhotos = allPhotos.filter((eachPhoto) => !usedNames.includes(eachPhoto.public_id));

  console.log("Photos in Cloudinary: " + allPhotos.length);
  console.log("Used by places: " + (allPhotos.length - unusedPhotos.length));
  console.log("Not used anymore: " + unusedPhotos.length);
  unusedPhotos.forEach((eachPhoto) => {
    console.log(" - " + eachPhoto.public_id + " (" + Math.round(eachPhoto.bytes / 1000) + " KB)");
  });

  if (unusedPhotos.length > 0 && reallyDelete) {
    const unusedLinks = unusedPhotos.map((eachPhoto) => eachPhoto.secure_url);
    await deletePhotos(unusedLinks);
    console.log("Deleted " + unusedPhotos.length + " photos from Cloudinary");
  } else if (unusedPhotos.length > 0) {
    console.log("Nothing deleted. Run it again with --delete to delete them");
  }

  await mongoose.disconnect();
}

cleanupPhotos().catch((error) => {
  console.log("The cleanup didn't work", error);
  mongoose.disconnect();
});
