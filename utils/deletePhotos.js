const cloudinary = require("cloudinary").v2;

// my Cloudinary account, the values come from .env
cloudinary.config({
  cloud_name: process.env.CLOUDINARY_NAME,
  api_key: process.env.CLOUDINARY_KEY,
  api_secret: process.env.CLOUDINARY_SECRET,
});

// turns a photo link into its name in Cloudinary:
// https://res.cloudinary.com/mycloud/image/upload/v123/wanderspot/abc.jpg  ->  wanderspot/abc
// It gives back null for links that are not mine, so I never delete something that isn't from my app
function getPhotoName(url) {
  const myLinkStart = "https://res.cloudinary.com/" + process.env.CLOUDINARY_NAME + "/image/upload/";
  if (typeof url !== "string" || !url.startsWith(myLinkStart)) {
    return null;
  }

  let photoName = url.replace(myLinkStart, "");
  photoName = photoName.replace(/^v\d+\//, ""); // takes out the version, like v123/
  photoName = photoName.replace(/\.[a-zA-Z]+$/, ""); // takes out the ending, like .jpg

  // only photos from my wanderspot folder
  if (!photoName.startsWith("wanderspot/")) {
    return null;
  }

  return photoName;
}

// deletes photos from Cloudinary, so it doesn't fill up with photos the app doesn't use anymore.
// If Cloudinary fails I only write it in the console: the place was already deleted or saved,
// so the user shouldn't see an error because of this
async function deletePhotos(imageUrls) {
  if (!imageUrls || imageUrls.length === 0) {
    return;
  }

  for (let i = 0; i < imageUrls.length; i++) {
    const photoName = getPhotoName(imageUrls[i]);
    if (photoName === null) {
      continue;
    }

    try {
      await cloudinary.uploader.destroy(photoName);
    } catch (error) {
      console.log("Could not delete the photo " + photoName + " from Cloudinary", error);
    }
  }
}

module.exports = { deletePhotos, getPhotoName };
