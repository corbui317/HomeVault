import React, { useState } from 'react';
import {
  TextField,
  Typography,
  Box,
  Alert,
  RadioGroup,
  FormControlLabel,
  Radio,
  Button,
  Paper,
  Link,
} from '@mui/material';
import { CloudUpload, OpenInNew } from '@mui/icons-material';

const FirebaseStep = ({ config, onChange, validationStatus }) => {
  const [fileError, setFileError] = useState(null);

  const handleMethodChange = (e) => {
    onChange({ method: e.target.value });
    setFileError(null);
  };

  const handleFileUpload = (e) => {
    const file = e.target.files[0];
    if (!file) return;

    setFileError(null);

    if (!file.name.endsWith('.json')) {
      setFileError('Please upload a JSON file');
      return;
    }

    const reader = new FileReader();
    reader.onload = (event) => {
      try {
        const json = JSON.parse(event.target.result);
        
        // Validate it's a service account file
        if (!json.type || json.type !== 'service_account') {
          setFileError('Invalid service account file');
          return;
        }

        onChange({
          serviceAccountJson: JSON.stringify(json),
          projectId: json.project_id || '',
        });
      } catch (err) {
        setFileError('Invalid JSON file: ' + err.message);
      }
    };
    reader.readAsText(file);
  };

  const handleJsonChange = (value) => {
    onChange({ serviceAccountJson: value });
    
    // Try to extract project ID
    try {
      const json = JSON.parse(value);
      if (json.project_id) {
        onChange({ projectId: json.project_id });
      }
    } catch (err) {
      // Ignore parse errors while typing
    }
  };

  return (
    <Box>
      <Typography variant="h6" gutterBottom>
        Firebase Authentication
      </Typography>
      <Typography variant="body2" color="text.secondary" paragraph>
        HomeVault uses Firebase for user authentication. You'll need a Firebase service account.
      </Typography>

      <Alert severity="info" sx={{ mb: 3 }}>
        <Typography variant="body2" gutterBottom>
          <strong>Don't have a Firebase service account?</strong>
        </Typography>
        <Typography variant="body2">
          1. Go to{' '}
          <Link
            href="https://console.firebase.google.com/"
            target="_blank"
            rel="noopener"
          >
            Firebase Console <OpenInNew fontSize="small" />
          </Link>
        </Typography>
        <Typography variant="body2">
          2. Select your project → Project Settings → Service Accounts
        </Typography>
        <Typography variant="body2">
          3. Click "Generate New Private Key"
        </Typography>
      </Alert>

      <Box sx={{ mt: 3 }}>
        <Typography variant="subtitle2" gutterBottom>
          How would you like to provide your service account?
        </Typography>
        
        <RadioGroup value={config.method} onChange={handleMethodChange}>
          <FormControlLabel
            value="file"
            control={<Radio />}
            label="Upload JSON file (Recommended for local development)"
          />
          <FormControlLabel
            value="inline"
            control={<Radio />}
            label="Paste JSON directly (Recommended for Docker/Cloud)"
          />
        </RadioGroup>

        <Box sx={{ mt: 3 }}>
          {config.method === 'file' && (
            <Box>
              <Button
                variant="outlined"
                component="label"
                startIcon={<CloudUpload />}
                fullWidth
                sx={{ mb: 2 }}
              >
                Upload Service Account JSON
                <input
                  type="file"
                  hidden
                  accept=".json"
                  onChange={handleFileUpload}
                />
              </Button>
              
              {config.serviceAccountJson && (
                <Alert severity="success">
                  Service account file loaded successfully!
                  {config.projectId && (
                    <Typography variant="body2" sx={{ mt: 1 }}>
                      Project ID: <strong>{config.projectId}</strong>
                    </Typography>
                  )}
                </Alert>
              )}
              
              {fileError && (
                <Alert severity="error">{fileError}</Alert>
              )}
            </Box>
          )}

          {config.method === 'inline' && (
            <TextField
              fullWidth
              label="Service Account JSON"
              value={config.serviceAccountJson}
              onChange={(e) => handleJsonChange(e.target.value)}
              multiline
              rows={10}
              placeholder='{"type": "service_account", "project_id": "...", ...}'
              helperText="Paste the entire JSON content from your downloaded service account file"
            />
          )}
        </Box>

        {validationStatus?.valid === false && (
          <Alert severity="error" sx={{ mt: 2 }}>
            {validationStatus.message || 'Firebase validation failed'}
          </Alert>
        )}

        {validationStatus?.valid === true && (
          <Alert severity="success" sx={{ mt: 2 }}>
            Firebase configuration validated successfully!
          </Alert>
        )}
      </Box>
    </Box>
  );
};

export default FirebaseStep;
