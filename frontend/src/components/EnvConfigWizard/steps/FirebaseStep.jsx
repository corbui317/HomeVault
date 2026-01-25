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
  Divider,
} from '@mui/material';
import { CloudUpload, OpenInNew } from '@mui/icons-material';

const FirebaseStep = ({ config, onChange, validationStatus }) => {
  const [fileError, setFileError] = useState(null);
  const [clientConfigError, setClientConfigError] = useState(null);

  const handleMethodChange = (e) => {
    onChange({ method: e.target.value });
    setFileError(null);
  };

  const handleClientConfigChange = (value) => {
    setClientConfigError(null);
    onChange({ clientConfigJson: value });

    // Try to parse and validate
    try {
      const json = JSON.parse(value);
      if (json.apiKey && json.authDomain && json.projectId) {
        // Valid client config
        setClientConfigError(null);
      } else {
        setClientConfigError('Missing required fields (apiKey, authDomain, projectId)');
      }
    } catch (err) {
      // Ignore parse errors while typing
    }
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
        Firebase Authentication Setup
      </Typography>
      <Typography variant="body2" color="text.secondary" paragraph>
        HomeVault uses Firebase for user authentication. You'll need two pieces of configuration from your Firebase project.
      </Typography>

      <Alert severity="info" sx={{ mb: 3 }}>
        <Typography variant="body2" gutterBottom>
          <strong>Setting up Firebase</strong>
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
          2. Create a new project or select an existing one
        </Typography>
        <Typography variant="body2">
          3. Enable Authentication (Email/Password, Google, etc.)
        </Typography>
      </Alert>

      {/* Section 1: Client Configuration */}
      <Paper variant="outlined" sx={{ p: 3, mb: 3 }}>
        <Typography variant="subtitle1" gutterBottom fontWeight="bold">
          1. Firebase Web App Configuration (Client-Side)
        </Typography>
        <Typography variant="body2" color="text.secondary" paragraph>
          From Firebase Console → Project Settings → General → Your apps → Web app
        </Typography>

        <TextField
          fullWidth
          label="Firebase Client Config (JSON)"
          value={config.clientConfigJson || ''}
          onChange={(e) => handleClientConfigChange(e.target.value)}
          multiline
          rows={8}
          placeholder={`{
  "apiKey": "AIzaSy...",
  "authDomain": "your-app.firebaseapp.com",
  "projectId": "your-project-id",
  "storageBucket": "your-app.appspot.com",
  "messagingSenderId": "1234567890",
  "appId": "1:1234567890:web:..."
}`}
          helperText="Copy the firebaseConfig object from your Firebase web app settings"
          error={!!clientConfigError}
        />
        {clientConfigError && (
          <Alert severity="warning" sx={{ mt: 1 }}>
            {clientConfigError}
          </Alert>
        )}
        {config.clientConfigJson && !clientConfigError && (
          <Alert severity="success" sx={{ mt: 1 }}>
            Client configuration looks good!
          </Alert>
        )}
      </Paper>

      {/* Section 2: Service Account */}
      <Paper variant="outlined" sx={{ p: 3 }}>
        <Typography variant="subtitle1" gutterBottom fontWeight="bold">
          2. Firebase Service Account (Server-Side)
        </Typography>
        <Typography variant="body2" color="text.secondary" paragraph>
          From Firebase Console → Project Settings → Service Accounts → Generate New Private Key
        </Typography>

        <Box sx={{ mt: 2 }}>
          <Typography variant="subtitle2" gutterBottom>
            How would you like to provide your service account?
          </Typography>

          <RadioGroup value={config.method} onChange={handleMethodChange}>
            <FormControlLabel
              value="file"
              control={<Radio />}
              label="Upload JSON file (Recommended)"
            />
            <FormControlLabel
              value="inline"
              control={<Radio />}
              label="Paste JSON directly"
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
                value={config.serviceAccountJson || ''}
                onChange={(e) => handleJsonChange(e.target.value)}
                multiline
                rows={10}
                placeholder='{"type": "service_account", "project_id": "...", "private_key": "...", ...}'
                helperText="Paste the entire JSON content from your downloaded service account file"
              />
            )}
          </Box>
        </Box>
      </Paper>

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
  );
};

export default FirebaseStep;
