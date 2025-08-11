import RNFS from 'react-native-fs';
import axios from 'axios';
import { getAssetsDirectoryPath } from './assetUtils';

export const downloadAssets = async (
  folderName,
  progressCallback,
  statusCallback,
) => {
  try {
    const baseUrl = 'https://somprazquiz.digilateral.com/downloadcricAll/DIGI';
    const localBasePath = getAssetsDirectoryPath(folderName);

    // Check if assets already exist
    if (await RNFS.exists(localBasePath)) {
      statusCallback('Assets already exist');
      progressCallback(100);
      return true;
    }

    // Fetch file manifest
    statusCallback('Fetching file list...');
    const { data } = await axios.get(baseUrl); // Note: Removed ${folderName} from URL
    
    // Validate response structure
    if (!data.mainFolder || !Array.isArray(data.files)) {
      throw new Error('Invalid file manifest format');
    }

    // Create base directory
    await RNFS.mkdir(localBasePath);

    // Download all files
    let totalFiles = 0;
    let downloadedFiles = 0;

    // Calculate total files
    data.files.forEach(folderData => {
      if (Array.isArray(folderData.files)) {
        totalFiles += folderData.files.length;
      }
    });

    // Download files from each folder
    for (const folderData of data.files) {
      if (!Array.isArray(folderData.files)) continue;

      // Remove trailing slash from folder name if present
      const cleanFolderName = folderData.folder.replace(/\/$/, '');
      const folderPath = `${localBasePath}/${cleanFolderName}`;
      
      await RNFS.mkdir(folderPath);

      for (const file of folderData.files) {
        try {
          statusCallback(`Downloading ${file.fileName}...`);

          const filePath = `${folderPath}/${file.fileName}`;
          
          // Skip if file already exists (optional)
          if (await RNFS.exists(filePath)) {
            downloadedFiles++;
            progressCallback((downloadedFiles / totalFiles) * 100);
            continue;
          }

          await RNFS.downloadFile({
            fromUrl: file.url,
            toFile: filePath,
            progress: res => {
              const overallProgress = Math.min(
                100,
                ((downloadedFiles + (res.bytesWritten / res.contentLength)) / 
                  totalFiles) * 100
              );
              progressCallback(overallProgress);
            },
          }).promise;

          downloadedFiles++;
          progressCallback((downloadedFiles / totalFiles) * 100);
        } catch (error) {
          console.error(`Failed to download ${file.fileName}:`, error);
          // Continue with next file even if one fails
        }
      }
    }

    statusCallback('Download complete!');
    return true;
  } catch (error) {
    console.error('Asset download failed:', error);
    statusCallback(`Error: ${error.message}`);
    throw error;
  }
};