import RNFS from 'react-native-fs';

export const getAssetsDirectoryPath = (folderName) => {
  return `${RNFS.DocumentDirectoryPath}/${folderName}`;
};

export const checkAssetsExist = async (folderName) => {
  const dirPath = getAssetsDirectoryPath(folderName);
  return await RNFS.exists(dirPath);
};

export const createAssetsDirectory = async (folderName) => {
  const dirPath = getAssetsDirectoryPath(folderName);
  await RNFS.mkdir(dirPath);
  return dirPath;
};