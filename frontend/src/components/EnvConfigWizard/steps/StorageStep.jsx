import React, { useState } from 'react';
import {
  TextField,
  Typography,
  Box,
  Alert,
  FormControl,
  InputLabel,
  Select,
  MenuItem,
  Accordion,
  AccordionSummary,
  AccordionDetails,
  Chip,
  InputAdornment,
  IconButton,
  Link,
} from '@mui/material';
import {
  ExpandMore,
  Storage as StorageIcon,
  Cloud,
  Folder,
  Visibility,
  VisibilityOff,
} from '@mui/icons-material';

const STORAGE_PROVIDERS = {
  local: {
    name: 'Local Filesystem',
    icon: <Folder />,
    description: 'Store files on local disk',
    recommended: 'Development',
    pricing: 'Free (uses disk space)',
  },
  s3: {
    name: 'AWS S3',
    icon: <Cloud />,
    description: 'Amazon Web Services S3',
    recommended: 'Production (Enterprise)',
    pricing: '$0.023/GB/month + transfer',
  },
  's3-compatible-digitalocean': {
    name: 'DigitalOcean Spaces',
    icon: <Cloud />,
    description: 'S3-compatible object storage',
    recommended: 'Small to Medium Apps',
    pricing: '$5/month (250GB + 1TB transfer)',
  },
  's3-compatible-minio': {
    name: 'MinIO (Self-Hosted)',
    icon: <StorageIcon />,
    description: 'Self-hosted S3-compatible storage',
    recommended: 'Privacy-focused',
    pricing: 'Hardware costs only',
  },
  's3-compatible-backblaze': {
    name: 'Backblaze B2',
    icon: <Cloud />,
    description: 'Low-cost cloud storage',
    recommended: 'Cost-conscious',
    pricing: '$0.005/GB/month',
  },
  's3-compatible-wasabi': {
    name: 'Wasabi Hot Storage',
    icon: <Cloud />,
    description: 'High-performance storage',
    recommended: 'High bandwidth',
    pricing: '$5.99/TB/month (no egress fees)',
  },
};

const S3_COMPATIBLE_ENDPOINTS = {
  digitalocean: {
    regions: {
      'nyc3': 'https://nyc3.digitaloceanspaces.com',
      'sfo3': 'https://sfo3.digitaloceanspaces.com',
      'ams3': 'https://ams3.digitaloceanspaces.com',
      'sgp1': 'https://sgp1.digitaloceanspaces.com',
      'fra1': 'https://fra1.digitaloceanspaces.com',
    },
  },
  backblaze: {
    regions: {
      'us-west-001': 'https://s3.us-west-001.backblazeb2.com',
      'us-west-002': 'https://s3.us-west-002.backblazeb2.com',
      'eu-central-003': 'https://s3.eu-central-003.backblazeb2.com',
    },
  },
  wasabi: {
    regions: {
      'us-east-1': 'https://s3.us-east-1.wasabisys.com',
      'us-east-2': 'https://s3.us-east-2.wasabisys.com',
      'us-west-1': 'https://s3.us-west-1.wasabisys.com',
      'eu-central-1': 'https://s3.eu-central-1.wasabisys.com',
      'ap-northeast-1': 'https://s3.ap-northeast-1.wasabisys.com',
    },
  },
};

const StorageStep = ({ config, onChange, validationStatus }) => {
  const [showSecrets, setShowSecrets] = useState(false);
  const [selectedProvider, setSelectedProvider] = useState(
    config.type === 'local' ? 'local' : 
    config.type === 's3' ? 's3' : 
    `s3-compatible-${config.s3Compatible?.provider || 'minio'}`
  );

  const handleProviderChange = (provider) => {
    setSelectedProvider(provider);
    
    if (provider === 'local') {
      onChange({ type: 'local' });
    } else if (provider === 's3') {
      onChange({ type: 's3' });
    } else {
      const s3Provider = provider.replace('s3-compatible-', '');
      onChange({ 
        type: 's3-compatible',
        s3Compatible: {
          ...config.s3Compatible,
          provider: s3Provider,
        },
      });
    }
  };

  const updateLocalConfig = (field, value) => {
    onChange({
      local: { ...config.local, [field]: value },
    });
  };

  const updateS3Config = (field, value) => {
    onChange({
      s3: { ...config.s3, [field]: value },
    });
  };

  const updateS3CompatibleConfig = (field, value) => {
    onChange({
      s3Compatible: { ...config.s3Compatible, [field]: value },
    });
  };

  const renderLocalConfig = () => (
    <Box sx={{ mt: 2 }}>
      <TextField
        fullWidth
        label="Upload Directory"
        value={config.local?.uploadsDir || './uploads'}
        onChange={(e) => updateLocalConfig('uploadsDir', e.target.value)}
        helperText="Directory where photos will be stored"
      />
      <Alert severity="info" sx={{ mt: 2 }}>
        Local storage is simple but not recommended for production.
      </Alert>
    </Box>
  );

  const renderS3Config = () => (
    <Box sx={{ mt: 2, display: 'flex', flexDirection: 'column', gap: 2 }}>
      <TextField
        fullWidth
        label="S3 Bucket Name"
        value={config.s3?.bucketName || ''}
        onChange={(e) => updateS3Config('bucketName', e.target.value)}
        placeholder="my-homevault-photos"
      />

      <FormControl fullWidth>
        <InputLabel>AWS Region</InputLabel>
        <Select
          value={config.s3?.region || 'us-east-1'}
          label="AWS Region"
          onChange={(e) => updateS3Config('region', e.target.value)}
        >
          <MenuItem value="us-east-1">US East (N. Virginia)</MenuItem>
          <MenuItem value="us-east-2">US East (Ohio)</MenuItem>
          <MenuItem value="us-west-1">US West (N. California)</MenuItem>
          <MenuItem value="us-west-2">US West (Oregon)</MenuItem>
          <MenuItem value="eu-west-1">EU (Ireland)</MenuItem>
          <MenuItem value="eu-central-1">EU (Frankfurt)</MenuItem>
          <MenuItem value="ap-southeast-1">Asia Pacific (Singapore)</MenuItem>
          <MenuItem value="ap-northeast-1">Asia Pacific (Tokyo)</MenuItem>
        </Select>
      </FormControl>

      <TextField
        fullWidth
        label="AWS Access Key ID"
        value={config.s3?.accessKeyId || ''}
        onChange={(e) => updateS3Config('accessKeyId', e.target.value)}
        placeholder="AKIA..."
      />

      <TextField
        fullWidth
        label="AWS Secret Access Key"
        type={showSecrets ? 'text' : 'password'}
        value={config.s3?.secretAccessKey || ''}
        onChange={(e) => updateS3Config('secretAccessKey', e.target.value)}
        InputProps={{
          endAdornment: (
            <InputAdornment position="end">
              <IconButton onClick={() => setShowSecrets(!showSecrets)} edge="end">
                {showSecrets ? <VisibilityOff /> : <Visibility />}
              </IconButton>
            </InputAdornment>
          ),
        }}
      />
    </Box>
  );

  const renderS3CompatibleConfig = () => {
    const provider = config.s3Compatible?.provider || 'minio';
    const endpoints = S3_COMPATIBLE_ENDPOINTS[provider];

    return (
      <Box sx={{ mt: 2, display: 'flex', flexDirection: 'column', gap: 2 }}>
        <TextField
          fullWidth
          label="Bucket Name"
          value={config.s3Compatible?.bucketName || ''}
          onChange={(e) => updateS3CompatibleConfig('bucketName', e.target.value)}
        />

        {provider !== 'minio' && endpoints && (
          <FormControl fullWidth>
            <InputLabel>Region</InputLabel>
            <Select
              value={config.s3Compatible?.region || Object.keys(endpoints.regions)[0]}
              label="Region"
              onChange={(e) => {
                const region = e.target.value;
                updateS3CompatibleConfig('region', region);
                updateS3CompatibleConfig('endpoint', endpoints.regions[region]);
              }}
            >
              {Object.keys(endpoints.regions).map((region) => (
                <MenuItem key={region} value={region}>
                  {region}
                </MenuItem>
              ))}
            </Select>
          </FormControl>
        )}

        <TextField
          fullWidth
          label="Endpoint URL"
          value={config.s3Compatible?.endpoint || ''}
          onChange={(e) => updateS3CompatibleConfig('endpoint', e.target.value)}
          placeholder={provider === 'minio' ? 'http://localhost:9000' : ''}
        />

        <TextField
          fullWidth
          label="Access Key"
          value={config.s3Compatible?.accessKey || ''}
          onChange={(e) => updateS3CompatibleConfig('accessKey', e.target.value)}
        />

        <TextField
          fullWidth
          label="Secret Key"
          type={showSecrets ? 'text' : 'password'}
          value={config.s3Compatible?.secretKey || ''}
          onChange={(e) => updateS3CompatibleConfig('secretKey', e.target.value)}
          InputProps={{
            endAdornment: (
              <InputAdornment position="end">
                <IconButton onClick={() => setShowSecrets(!showSecrets)} edge="end">
                  {showSecrets ? <VisibilityOff /> : <Visibility />}
                </IconButton>
              </InputAdornment>
            ),
          }}
        />
      </Box>
    );
  };

  return (
    <Box>
      <Typography variant="h6" gutterBottom>
        Storage Configuration
      </Typography>
      <Typography variant="body2" color="text.secondary" paragraph>
        Choose where your photos will be stored.
      </Typography>

      <Box sx={{ mt: 3 }}>
        {Object.entries(STORAGE_PROVIDERS).map(([key, provider]) => (
          <Accordion
            key={key}
            expanded={selectedProvider === key}
            onChange={() => handleProviderChange(key)}
          >
            <AccordionSummary expandIcon={<ExpandMore />}>
              <Box sx={{ display: 'flex', alignItems: 'center', gap: 2, width: '100%' }}>
                {provider.icon}
                <Box sx={{ flexGrow: 1 }}>
                  <Typography variant="subtitle1">{provider.name}</Typography>
                  <Typography variant="caption" color="text.secondary">
                    {provider.description}
                  </Typography>
                </Box>
                <Box sx={{ display: 'flex', gap: 1 }}>
                  <Chip label={provider.recommended} size="small" color="primary" variant="outlined" />
                  <Chip label={provider.pricing} size="small" />
                </Box>
              </Box>
            </AccordionSummary>
            <AccordionDetails>
              {key === 'local' && renderLocalConfig()}
              {key === 's3' && renderS3Config()}
              {key.startsWith('s3-compatible') && renderS3CompatibleConfig()}
            </AccordionDetails>
          </Accordion>
        ))}
      </Box>

      {validationStatus?.valid === false && (
        <Alert severity="error" sx={{ mt: 2 }}>
          {validationStatus.message || 'Storage validation failed'}
        </Alert>
      )}

      {validationStatus?.valid === true && (
        <Alert severity="success" sx={{ mt: 2 }}>
          Storage configuration validated successfully!
        </Alert>
      )}
    </Box>
  );
};

export default StorageStep;
