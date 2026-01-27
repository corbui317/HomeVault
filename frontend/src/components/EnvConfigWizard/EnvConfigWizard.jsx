import React, { useState } from 'react';
import {
  Stepper,
  Step,
  StepLabel,
  Box,
  Button,
  Paper,
  Typography,
  Alert,
  CircularProgress,
  FormControlLabel,
  Checkbox,
  Collapse,
} from '@mui/material';
import MongoDBStep from './steps/MongoDBStep';
import FirebaseStep from './steps/FirebaseStep';
import StorageStep from './steps/StorageStep';
import ReviewStep from './steps/ReviewStep';
import { validateConfiguration } from './utils/validation';

const steps = ['Database', 'Authentication', 'Storage', 'Review & Save'];

const EnvConfigWizard = ({ onComplete, initialConfig = {} }) => {
  const [activeStep, setActiveStep] = useState(0);
  const [config, setConfig] = useState({
    mongodb: {
      uri: initialConfig.MONGODB_URI || 'mongodb://homevault:password@mongo:27017/homevault?authSource=admin',
      username: initialConfig.MONGODB_ROOT_USERNAME || 'homevault',
      password: initialConfig.MONGODB_ROOT_PASSWORD || '',
    },
    firebase: {
      method: initialConfig.FIREBASE_SERVICE_ACCOUNT_KEY ? 'inline' : 'file',
      serviceAccountPath: initialConfig.FIREBASE_SERVICE_ACCOUNT_KEY_PATH || '',
      serviceAccountJson: initialConfig.FIREBASE_SERVICE_ACCOUNT_KEY || '',
      clientConfigJson: '',
      projectId: '',
    },
    storage: {
      type: initialConfig.STORAGE_TYPE || 'local',
      local: {
        uploadsDir: initialConfig.UPLOADS_DIR || './uploads',
      },
      s3: {
        bucketName: initialConfig.S3_BUCKET_NAME || '',
        region: initialConfig.AWS_REGION || 'us-east-1',
        accessKeyId: initialConfig.AWS_ACCESS_KEY_ID || '',
        secretAccessKey: initialConfig.AWS_SECRET_ACCESS_KEY || '',
      },
      s3Compatible: {
        provider: 'minio', // minio, digitalocean, backblaze, wasabi
        endpoint: initialConfig.S3_ENDPOINT || '',
        bucketName: initialConfig.S3_BUCKET_NAME || '',
        accessKey: initialConfig.S3_ACCESS_KEY || '',
        secretKey: initialConfig.S3_SECRET_KEY || '',
        useSsl: initialConfig.S3_USE_SSL !== 'false',
        region: initialConfig.S3_REGION || 'us-east-1',
      },
    },
    server: {
      backendPort: initialConfig.BACKEND_PORT || '5000',
      frontendPort: initialConfig.FRONTEND_PORT || '3000',
      nodeEnv: initialConfig.NODE_ENV || 'development',
    },
  });

  const [validationStatus, setValidationStatus] = useState({});
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState(null);
  const [skipValidation, setSkipValidation] = useState(false);

  const handleNext = async () => {
    setError(null);
    setLoading(true);

    try {
      // Skip validation if user chose to skip
      if (!skipValidation && activeStep < steps.length - 1) {
        // Validate current step before proceeding
        const stepValidation = await validateCurrentStep();
        
        if (!stepValidation.valid) {
          setError(stepValidation.error);
          setLoading(false);
          return;
        }

        setValidationStatus(prev => ({
          ...prev,
          [activeStep]: { valid: true, message: 'Validated successfully' }
        }));
      }

      if (activeStep === steps.length - 1) {
        // Final step - save configuration
        await saveConfiguration();
      } else {
        setActiveStep((prevStep) => prevStep + 1);
      }
    } catch (err) {
      setError(err.message || 'Validation failed');
    } finally {
      setLoading(false);
    }
  };

  const handleBack = () => {
    setActiveStep((prevStep) => prevStep - 1);
    setError(null);
  };

  const updateConfig = (section, data) => {
    setConfig((prev) => ({
      ...prev,
      [section]: { ...prev[section], ...data },
    }));
  };

  const validateCurrentStep = async () => {
    switch (activeStep) {
      case 0: // MongoDB
        return await validateConfiguration.mongodb(config.mongodb);
      case 1: // Firebase
        return await validateConfiguration.firebase(config.firebase);
      case 2: // Storage
        return await validateConfiguration.storage(config.storage);
      case 3: // Review
        return { valid: true };
      default:
        return { valid: true };
    }
  };

  const saveConfiguration = async () => {
    try {
      // Parse Firebase configurations
      let clientConfig, serviceAccount;

      try {
        clientConfig = JSON.parse(config.firebase.clientConfigJson || '{}');
      } catch (err) {
        throw new Error('Invalid Firebase client configuration JSON');
      }

      try {
        serviceAccount = JSON.parse(config.firebase.serviceAccountJson || '{}');
      } catch (err) {
        throw new Error('Invalid Firebase service account JSON');
      }

      // Validate required fields
      if (!clientConfig.apiKey || !clientConfig.projectId) {
        throw new Error('Firebase client config missing required fields (apiKey, projectId)');
      }

      if (!serviceAccount.type || serviceAccount.type !== 'service_account') {
        throw new Error('Invalid service account file');
      }

      // Call the new complete-setup endpoint
      const response = await fetch('/api/config/complete-setup', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          firebase: {
            clientConfig,
            serviceAccount
          }
        }),
      });

      if (!response.ok) {
        const error = await response.json();
        throw new Error(error.error || 'Failed to save configuration');
      }

      const result = await response.json();

      if (onComplete) {
        onComplete(result);
      }
    } catch (err) {
      throw new Error(`Setup failed: ${err.message}`);
    }
  };

  const getStepContent = (step) => {
    switch (step) {
      case 0:
        return (
          <MongoDBStep
            config={config.mongodb}
            onChange={(data) => updateConfig('mongodb', data)}
            validationStatus={validationStatus[0]}
          />
        );
      case 1:
        return (
          <FirebaseStep
            config={config.firebase}
            onChange={(data) => updateConfig('firebase', data)}
            validationStatus={validationStatus[1]}
          />
        );
      case 2:
        return (
          <StorageStep
            config={config.storage}
            onChange={(data) => updateConfig('storage', data)}
            validationStatus={validationStatus[2]}
          />
        );
      case 3:
        return <ReviewStep config={config} />;
      default:
        return 'Unknown step';
    }
  };

  return (
    <Box sx={{ width: '100%', maxWidth: 900, mx: 'auto', p: 3 }}>
      <Paper elevation={3} sx={{ p: 4 }}>
        <Typography variant="h4" gutterBottom align="center">
          HomeVault Configuration Wizard
        </Typography>
        <Typography variant="body2" color="text.secondary" align="center" paragraph>
          Let's set up your environment configuration step by step
        </Typography>

        <Stepper activeStep={activeStep} sx={{ pt: 3, pb: 5 }}>
          {steps.map((label, index) => (
            <Step key={label}>
              <StepLabel
                error={validationStatus[index]?.valid === false}
              >
                {label}
              </StepLabel>
            </Step>
          ))}
        </Stepper>

        <Collapse in={!!error}>
          <Alert severity="error" sx={{ mb: 3 }} onClose={() => setError(null)}>
            <Typography variant="body2" fontWeight="bold" gutterBottom>
              Configuration Error
            </Typography>
            <Typography variant="body2">
              {error}
            </Typography>
          </Alert>
        </Collapse>

        <Box sx={{ minHeight: 400 }}>
          {getStepContent(activeStep)}
        </Box>

        <Box sx={{ pt: 3 }}>
          {activeStep < steps.length - 1 && (
            <FormControlLabel
              control={
                <Checkbox
                  checked={skipValidation}
                  onChange={(e) => setSkipValidation(e.target.checked)}
                  color="warning"
                />
              }
              label={
                <Typography variant="body2" color="text.secondary">
                  Skip validation (advanced users only)
                </Typography>
              }
            />
          )}
          
          <Box sx={{ display: 'flex', justifyContent: 'space-between', mt: 2 }}>
            <Button
              disabled={activeStep === 0 || loading}
              onClick={handleBack}
            >
              Back
            </Button>
            <Button
              variant="contained"
              onClick={handleNext}
              disabled={loading}
              startIcon={loading && <CircularProgress size={20} />}
            >
              {activeStep === steps.length - 1 ? 'Save & Finish' : 'Next'}
            </Button>
          </Box>
        </Box>
      </Paper>
    </Box>
  );
};

export default EnvConfigWizard;
