#!/bin/bash

echo "🧹 Cleaning React Native project..."

# Go to android folder and remove Gradle cache & build
cd android || exit
echo "🗑  Removing .gradle and build folders..."
rm -rf .gradle
rm -rf build

# Clean Gradle
echo "🧼 Running gradlew clean..."
./gradlew clean

# Go back to root
cd ..

# Remove node_modules
echo "🗑  Removing node_modules..."
rm -rf node_modules

# Install dependencies
echo "📦 Installing dependencies..."
npm install
fi

echo "✅ Cleanup complete! You can now run: npx react-native run-android"


#first give it execute mode "chmod +x clean.sh"
#second run it using "./clean.sh"