// The Firebase project that stores saved businesses. Copy these values from the Firebase
// console: Project settings > Your apps > SDK setup and configuration.
// They only identify the project, so they are safe to publish. What keeps people's numbers
// private is firestore.rules.
//
// While apiKey is empty, saving online is switched off and the rest of the app works as usual.
export const FIREBASE_CONFIG = {
  apiKey: "AIzaSyBSTeWEn3CTGHFPcO9Jj7im8QzKYXE6bhE",
  authDomain: "business-health-tracker.firebaseapp.com",
  projectId: "business-health-tracker",
  appId: "1:663098972439:web:dca34b020a6849128bbf52",
};

// Set to true to use the local emulators in firebase.json instead of the real project.
export const USE_EMULATORS = false;
