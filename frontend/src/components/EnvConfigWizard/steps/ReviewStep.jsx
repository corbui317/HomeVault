import React from 'react';
import {
  Typography,
  Box,
  Paper,
  Grid,
  Chip,
  Divider,
  Alert,
} from '@mui/material';
import {
  CheckCircle,
  Storage,
  DataObject,
  Security,
} from '@mui/icons-material';

const ReviewStep = ({ config }) => {
  const maskSecret = (secret) => {
    if (!secret || secret.length < 8) return '••••••••';
    return secret.substring(0, 4) + '••••' + secret.substring(secret.length - 4);
  };

  const getStorageDisplayName = () => {
    if (config.storage.type === 'local') return 'Local Filesystem';
    if (config.storage.type === 's3') return 'AWS S3';
    if (config.storage.type === 's3-compatible') {
      const provider = config.storage.s3Compatible.provider;
      return provider.charAt(0).toUpperCase() + provider.slice(1) + ' (S3-compatible)';
    }
    return 'Unknown';
  };

  return (
    <Box>
      <Typography variant="h6" gutterBottom>
        Review Configuration
      </Typography>
      <Typography variant="body2" color="text.secondary" paragraph>
        Review your configuration before saving.
      </Typography>

      <Grid container spacing={3} sx={{ mt: 2 }}>
        <Grid item xs={12}>
          <Paper elevation={2} sx={{ p: 3 }}>
            <Box sx={{ display: 'flex', alignItems: 'center', gap: 1, mb: 2 }}>
              <DataObject color="primary" />
              <Typography variant="h6">MongoDB Database</Typography>
              <Chip label="Validated" color="success" size="small" icon={<CheckCircle />} />
            </Box>
            <Divider sx={{ mb: 2 }} />
            <Grid container spacing={2}>
              <Grid item xs={6}>
                <Typography variant="caption" color="text.secondary">Username</Typography>
                <Typography variant="body1">{config.mongodb.username}</Typography>
              </Grid>
              <Grid item xs={6}>
                <Typography variant="caption" color="text.secondary">Password</Typography>
                <Typography variant="body1">{maskSecret(config.mongodb.password)}</Typography>
              </Grid>
              <Grid item xs={12}>
                <Typography variant="caption" color="text.secondary">Connection URI</Typography>
                <Typography variant="body2" sx={{ fontFamily: 'monospace', wordBreak: 'break-all' }}>
                  {config.mongodb.uri}
                </Typography>
              </Grid>
            </Grid>
          </Paper>
        </Grid>

        <Grid item xs={12}>
          <Paper elevation={2} sx={{ p: 3 }}>
            <Box sx={{ display: 'flex', alignItems: 'center', gap: 1, mb: 2 }}>
              <Security color="primary" />
              <Typography variant="h6">Firebase Authentication</Typography>
              <Chip label="Validated" color="success" size="small" icon={<CheckCircle />} />
            </Box>
            <Divider sx={{ mb: 2 }} />
            <Grid container spacing={2}>
              <Grid item xs={6}>
                <Typography variant="caption" color="text.secondary">Method</Typography>
                <Typography variant="body1">
                  {config.firebase.method === 'file' ? 'Service Account File' : 'Inline JSON'}
                </Typography>
              </Grid>
              <Grid item xs={6}>
                <Typography variant="caption" color="text.secondary">Project ID</Typography>
                <Typography variant="body1">{config.firebase.projectId || 'N/A'}</Typography>
              </Grid>
            </Grid>
          </Paper>
        </Grid>

        <Grid item xs={12}>
          <Paper elevation={2} sx={{ p: 3 }}>
            <Box sx={{ display: 'flex', alignItems: 'center', gap: 1, mb: 2 }}>
              <Storage color="primary" />
              <Typography variant="h6">Storage Provider</Typography>
              <Chip label="Validated" color="success" size="small" icon={<CheckCircle />} />
            </Box>
            <Divider sx={{ mb: 2 }} />
            <Grid container spacing={2}>
              <Grid item xs={12}>
                <Typography variant="caption" color="text.secondary">Provider</Typography>
                <Typography variant="body1">{getStorageDisplayName()}</Typography>
              </Grid>

              {config.storage.type === 'local' && (
                <Grid item xs={12}>
                  <Typography variant="caption" color="text.secondary">Upload Directory</Typography>
                  <Typography variant="body1">{config.storage.local.uploadsDir}</Typography>
                </Grid>
              )}

              {config.storage.type === 's3' && (
                <>
                  <Grid item xs={6}>
                    <Typography variant="caption" color="text.secondary">Bucket Name</Typography>
                    <Typography variant="body1">{config.storage.s3.bucketName}</Typography>
                  </Grid>
                  <Grid item xs={6}>
                    <Typography variant="caption" color="text.secondary">Region</Typography>
                    <Typography variant="body1">{config.storage.s3.region}</Typography>
                  </Grid>
                </>
              )}

              {config.storage.type === 's3-compatible' && (
                <>
                  <Grid item xs={6}>
                    <Typography variant="caption" color="text.secondary">Bucket Name</Typography>
                    <Typography variant="body1">{config.storage.s3Compatible.bucketName}</Typography>
                  </Grid>
                  <Grid item xs={6}>
                    <Typography variant="caption" color="text.secondary">Endpoint</Typography>
                    <Typography variant="body2">{config.storage.s3Compatible.endpoint}</Typography>
                  </Grid>
                </>
              )}
            </Grid>
          </Paper>
        </Grid>
      </Grid>

      <Alert severity="info" sx={{ mt: 3 }}>
        <Typography variant="body2" gutterBottom fontWeight="bold">
          What happens next?
        </Typography>
        <Typography variant="body2">
          A .env file will be created with your configuration and the application will restart.
        </Typography>
      </Alert>
    </Box>
  );
};

export default ReviewStep;
