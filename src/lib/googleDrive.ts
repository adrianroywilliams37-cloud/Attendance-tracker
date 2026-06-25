import { CloudData } from './firebase';

const FILE_NAME = 'attendance_tracker_data.json';

/**
 * Finds the attendance file in the user's Google Drive or creates a new one if it doesn't exist.
 * Returns the Google Drive File ID.
 */
export async function findOrCreateDriveFile(accessToken: string): Promise<string> {
  const searchUrl = `https://www.googleapis.com/drive/v3/files?q=name='${FILE_NAME}' and trashed=false&fields=files(id)`;
  
  const searchRes = await fetch(searchUrl, {
    headers: { 
      Authorization: `Bearer ${accessToken}`,
      'Accept': 'application/json'
    }
  });

  if (!searchRes.ok) {
    const errorBody = await searchRes.text().catch(() => '');
    console.error('Google Drive search error:', searchRes.status, errorBody);
    throw new Error(`Google Drive search failed (${searchRes.status})`);
  }

  const searchData = await searchRes.json();
  if (searchData.files && searchData.files.length > 0) {
    return searchData.files[0].id;
  }

  // Create the file if not found
  const createUrl = 'https://www.googleapis.com/drive/v3/files';
  const createRes = await fetch(createUrl, {
    method: 'POST',
    headers: {
      Authorization: `Bearer ${accessToken}`,
      'Content-Type': 'application/json',
      'Accept': 'application/json'
    },
    body: JSON.stringify({
      name: FILE_NAME,
      mimeType: 'application/json'
    })
  });

  if (!createRes.ok) {
    const errorBody = await createRes.text().catch(() => '');
    console.error('Google Drive create error:', createRes.status, errorBody);
    throw new Error(`Failed to create data file in Google Drive (${createRes.status})`);
  }

  const createData = await createRes.json();
  return createData.id;
}

/**
 * Reads the content of the attendance data file from Google Drive.
 */
export async function readDriveFile(accessToken: string, fileId: string): Promise<CloudData | null> {
  const url = `https://www.googleapis.com/drive/v3/files/${fileId}?alt=media`;
  
  const res = await fetch(url, {
    headers: { 
      Authorization: `Bearer ${accessToken}`
    }
  });

  if (!res.ok) {
    if (res.status === 404) {
      return null;
    }
    const errorBody = await res.text().catch(() => '');
    console.error('Google Drive read error:', res.status, errorBody);
    throw new Error(`Failed to read data from Google Drive (${res.status})`);
  }

  try {
    return await res.json() as CloudData;
  } catch (err) {
    console.error('Failed to parse Google Drive data JSON:', err);
    return null;
  }
}

/**
 * Overwrites the content of the attendance data file in Google Drive.
 */
export async function writeDriveFile(accessToken: string, fileId: string, data: CloudData): Promise<boolean> {
  const url = `https://www.googleapis.com/upload/drive/v3/files/${fileId}?uploadType=media`;
  
  const res = await fetch(url, {
    method: 'PATCH',
    headers: {
      Authorization: `Bearer ${accessToken}`,
      'Content-Type': 'application/json'
    },
    body: JSON.stringify({
      ...data,
      updatedAt: Date.now()
    })
  });

  if (!res.ok) {
    const errorBody = await res.text().catch(() => '');
    console.error('Google Drive write error:', res.status, errorBody);
    throw new Error(`Failed to save data to Google Drive (${res.status})`);
  }

  return true;
}
