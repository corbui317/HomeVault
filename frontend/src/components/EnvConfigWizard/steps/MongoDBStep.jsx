import React from 'react';
import {
  TextField,
  Typography,
  Box,
  Alert,
  InputAdornment,
  IconButton,
  Tooltip,
  Button,
  CircularProgress,
} from '@mui/material';
import { Visibility, VisibilityOff, Info, CheckCircle } from '@mui/icons-material';
import { validateConfiguration } from '../utils/validation';

const MongoDBStep = ({ config, onChange, validationStatus }) => {
  const [showPassword, setShowPassword] = React.useState(false);
  const [testing, setTesting] = React.useState(false);
  const [testResult, setTestResult] = React.useState(null);

  const handleChange = (field, value) => {
    onChange({ [field]: value });
    setTestResult(null); // Clear test result when config changes
  };

  const handleTestConnection = async () => {
    setTesting(true);
    setTestResult(null);
    
    try {
      const result = await validateConfiguration.mongodb(config);
      setTestResult(result);
    } catch (error) {
      setTestResult({
        valid: false,
        error: error.message
      });
    } finally {
      setTesting(false);
    }
  };

  return (
    <Box>
      <Typography variant="h6" gutterBottom>
        MongoDB Configuration
      </Typography>
      <Typography variant="body2" color="text.secondary" paragraph>
        Configure your MongoDB database connection. This will be used to store photos, users, and albums.
      </Typography>

      <Box sx={{ display: 'flex', flexDirection: 'column', gap: 3, mt: 3 }}>
        <TextField
          fullWidth
          label="MongoDB Username"
          value={config.username}
          onChange={(e) => handleChange('username', e.target.value)}
          helperText="Database user with read/write permissions"
          InputProps={{
            endAdornment: (
              <InputAdornment position="end">
                <Tooltip title="Use a dedicated user for HomeVault with limited permissions">
                  <IconButton size="small">
                    <Info fontSize="small" />
                  </IconButton>
                </Tooltip>
              </InputAdornment>
            ),
          }}
        />

        <TextField
          fullWidth
          label="MongoDB Password"
          type={showPassword ? 'text' : 'password'}
          value={config.password}
          onChange={(e) => handleChange('password', e.target.value)}
          helperText="Strong password for database authentication"
          InputProps={{
            endAdornment: (
              <InputAdornment position="end">
                <IconButton
                  onClick={() => setShowPassword(!showPassword)}
                  edge="end"
                >
                  {showPassword ? <VisibilityOff /> : <Visibility />}
                </IconButton>
              </InputAdornment>
            ),
          }}
        />

        <TextField
          fullWidth
          label="MongoDB Connection URI"
          value={config.uri}
          onChange={(e) => handleChange('uri', e.target.value)}
          multiline
          rows={2}
          helperText="Full MongoDB connection string"
          placeholder="mongodb://username:password@host:27017/database?authSource=admin"
        />

        <Alert severity="info" icon={<Info />}>
          <Typography variant="body2" fontWeight="bold" gutterBottom>
            For Docker deployments:
          </Typography>
          <Typography variant="body2">
            Use <code>mongo</code> as the hostname (e.g., mongodb://user:pass@mongo:27017/homevault)
          </Typography>
        </Alert>

        <Button
          variant="outlined"
          onClick={handleTestConnection}
          disabled={testing || !config.uri || !config.username || !config.password}
          startIcon={testing ? <CircularProgress size={20} /> : <CheckCircle />}
          fullWidth
        >
          {testing ? 'Testing Connection...' : 'Test Connection'}
        </Button>

        {testResult && !testResult.valid && (
          <Alert severity="error">
            {testResult.error || 'MongoDB connection failed'}
          </Alert>
        )}

        {testResult && testResult.valid && (
          <Alert severity="success">
            {testResult.message || 'MongoDB connection successful!'}
          </Alert>
        )}

        {validationStatus?.valid === false && !testResult && (
          <Alert severity="error">
            {validationStatus.message || 'MongoDB connection failed'}
          </Alert>
        )}

        {validationStatus?.valid === true && !testResult && (
          <Alert severity="success">
            MongoDB connection validated successfully!
          </Alert>
        )}
      </Box>
    </Box>
  );
};

export default MongoDBStep;
