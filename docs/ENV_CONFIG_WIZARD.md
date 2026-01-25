# Environment Configuration Wizard

The HomeVault Environment Configuration Wizard is an interactive web-based UI that guides users through setting up all required environment variables for the application.

## Features

✅ **Multi-step guided setup** with 4 easy steps
✅ **Real-time validation** - Tests all credentials before saving
✅ **Support for 5 storage providers** - Local, AWS S3, DigitalOcean Spaces, MinIO, Backblaze B2, Wasabi
✅ **Firebase integration** - Upload service account or paste JSON
✅ **MongoDB testing** - Validates database connection
✅ **Beautiful Material-UI interface** - Modern, responsive design
✅ **Auto-generates .env file** - No manual editing required
✅ **Secure credential handling** - Passwords masked in UI

## Quick Start

### Integration Methods

#### 1. Standalone Setup Page

Create a dedicated setup route in your app:

```javascript
// In your App.jsx or routes file
import EnvConfigWizard from './components/EnvConfigWizard';

function SetupPage() {
  const handleComplete = (result) => {
    console.log('Configuration saved:', result);
    // Redirect to home or reload app
    window.location.href = '/';
  };

  return (
    <EnvConfigWizard onComplete={handleComplete} />
  );
}
```

#### 2. First-Run Flow

Auto-launch on first run if .env is missing:

```javascript
import { useState, useEffect } from 'react';
import EnvConfigWizard from './components/EnvConfigWizard';

function App() {
  const [needsSetup, setNeedsSetup] = useState(false);

  useEffect(() => {
    // Check if configuration exists
    fetch('/api/config/current')
      .then(res => res.json())
      .then(config => {
        // Check if critical config is missing
        if (!config.mongodb.uri || !config.firebase.projectId) {
          setNeedsSetup(true);
        }
      });
  }, []);

  if (needsSetup) {
    return <EnvConfigWizard onComplete={() => setNeedsSetup(false)} />;
  }

  return <YourNormalApp />;
}
```

#### 3. Admin Settings Panel

Add to your admin/settings page:

```javascript
import { Dialog, Button } from '@mui/material';
import EnvConfigWizard from './components/EnvConfigWizard';

function AdminSettings() {
  const [showWizard, setShowWizard] = useState(false);

  return (
    <>
      <Button onClick={() => setShowWizard(true)}>
        Reconfigure Environment
      </Button>
      
      <Dialog open={showWizard} maxWidth="md" fullWidth>
        <EnvConfigWizard 
          onComplete={() => setShowWizard(false)}
        />
      </Dialog>
    </>
  );
}
```

## Wizard Steps

### Step 1: MongoDB Database

- **Username**: Database user with read/write permissions
- **Password**: Strong password for authentication
- **Connection URI**: Full MongoDB connection string

**Validation**: Tests actual database connection

### Step 2: Firebase Authentication

Choose one method:
- **Upload JSON file**: Upload service account JSON (recommended for local dev)
- **Paste JSON**: Copy/paste service account JSON (recommended for Docker/Cloud)

**Auto-detects**:
- Project ID
- Validates service account structure

**Validation**: Initializes Firebase Admin SDK and tests auth access

### Step 3: Storage Provider

Choose from 6 options:

#### Local Filesystem
- **Best for**: Development, testing
- **Config**: Upload directory path
- **Cost**: Free (uses disk space)

#### AWS S3
- **Best for**: Enterprise production
- **Config**: Bucket name, region, access keys
- **Cost**: ~$0.023/GB/month + transfer
- **Validation**: Tests bucket access and write permissions

#### DigitalOcean Spaces
- **Best for**: Small to medium apps
- **Config**: Region, bucket name, access keys
- **Cost**: $5/month (250GB + 1TB transfer)
- **Validation**: Tests bucket access

#### MinIO (Self-Hosted)
- **Best for**: Privacy-focused, on-premises
- **Config**: Endpoint URL, bucket name, access keys
- **Cost**: Hardware only
- **Validation**: Tests endpoint connectivity

#### Backblaze B2
- **Best for**: Cost-conscious users
- **Config**: Region, bucket name, application keys
- **Cost**: $0.005/GB/month
- **Validation**: Tests bucket access

#### Wasabi Hot Storage
- **Best for**: High bandwidth needs
- **Config**: Region, bucket name, access keys
- **Cost**: $5.99/TB/month (no egress fees)
- **Validation**: Tests bucket access

### Step 4: Review & Save

- Review all settings
- See masked credentials for security
- One-click save to generate .env file

## API Endpoints

The wizard uses these backend endpoints:

### POST /api/config/test/mongodb
Tests MongoDB connection

**Request**:
```json
{
  "uri": "mongodb://...",
  "username": "homevault",
  "password": "..."
}
```

**Response**:
```json
{
  "success": true,
  "message": "MongoDB connection successful"
}
```

### POST /api/config/test/firebase
Validates Firebase service account

**Request**:
```json
{
  "serviceAccount": { 
    "type": "service_account",
    "project_id": "...",
    ...
  }
}
```

**Response**:
```json
{
  "success": true,
  "message": "Firebase service account validated",
  "projectId": "homevault-12345"
}
```

### POST /api/config/test/storage
Tests storage provider credentials

**Request (S3)**:
```json
{
  "type": "s3",
  "s3": {
    "bucketName": "my-bucket",
    "region": "us-east-1",
    "accessKeyId": "AKIA...",
    "secretAccessKey": "..."
  }
}
```

**Response**:
```json
{
  "success": true,
  "message": "AWS S3 bucket 'my-bucket' is accessible"
}
```

### POST /api/config/save
Saves configuration to .env file

**Request**: Full configuration object

**Response**:
```json
{
  "success": true,
  "message": "Configuration saved successfully",
  "envPath": "/opt/HomeVault/.env"
}
```

### GET /api/config/current
Gets current configuration (for loading existing values)

**Response**: Current configuration object

## File Structure

```
frontend/src/components/EnvConfigWizard/
├── EnvConfigWizard.jsx         # Main wizard component
├── index.js                    # Export
├── steps/
│   ├── MongoDBStep.jsx        # Step 1: Database config
│   ├── FirebaseStep.jsx       # Step 2: Auth config
│   ├── StorageStep.jsx        # Step 3: Storage config
│   └── ReviewStep.jsx         # Step 4: Review & save
└── utils/
    └── validation.js          # Validation logic

backend/routes/
└── config.js                  # API endpoints
```

## Customization

### Styling

The wizard uses Material-UI components. Customize via theme:

```javascript
import { ThemeProvider, createTheme } from '@mui/material';

const theme = createTheme({
  palette: {
    primary: {
      main: '#your-color',
    },
  },
});

<ThemeProvider theme={theme}>
  <EnvConfigWizard />
</ThemeProvider>
```

### Adding Storage Providers

1. Add provider to `STORAGE_PROVIDERS` in `StorageStep.jsx`
2. Add endpoint configuration if needed
3. Update backend validation in `config.js`
4. Update storage service factory

### Custom Validation

Modify `utils/validation.js` to add custom validation logic:

```javascript
export const validateConfiguration = {
  mongodb: async (config) => {
    // Your custom validation
    if (config.username.length < 3) {
      return {
        valid: false,
        error: 'Username too short'
      };
    }
    // ... existing validation
  },
};
```

## Error Handling

The wizard handles common errors:

- **Network errors**: Displays connection error message
- **Invalid credentials**: Shows validation error from backend
- **Missing fields**: Prevents advancing to next step
- **JSON parse errors**: Catches and displays meaningful messages

## Security Considerations

1. **Credentials in transit**: Always use HTTPS in production
2. **Password visibility**: Toggle password fields are masked by default
3. **Backend validation**: Never trust client-side validation alone
4. **File permissions**: Generated .env file has restricted permissions
5. **Secret storage**: Consider using Docker secrets for production

## Best Practices

1. **Test before save**: Always validate credentials before saving
2. **Backup existing .env**: Wizard overwrites .env file
3. **Use strong passwords**: Especially for MongoDB
4. **Least privilege**: Use IAM roles with minimal permissions for S3
5. **Environment parity**: Test configuration in staging before production

## Troubleshooting

### Wizard won't load
- Check that `/api/config/current` endpoint is accessible
- Verify backend server is running
- Check browser console for errors

### Validation fails for MongoDB
- Verify MongoDB is running and accessible
- Check connection string format
- Ensure authentication is enabled on MongoDB
- Verify network connectivity

### Firebase validation fails
- Ensure service account JSON is complete and valid
- Check that Firebase project has authentication enabled
- Verify service account has necessary permissions
- Check for network/firewall issues

### Storage validation fails
- **S3**: Verify bucket exists, credentials are correct, IAM permissions
- **S3-compatible**: Check endpoint URL is correct, SSL settings match
- **Local**: Ensure directory path is writable

### .env file not generated
- Check backend has write permissions to project directory
- Verify `/api/config/save` endpoint is accessible
- Check backend logs for errors

## Migration from Manual Setup

If you have an existing .env file:

1. Backup your current .env:
   ```bash
   cp .env .env.backup
   ```

2. Run the wizard - it will load existing values where possible

3. Validate all settings

4. Save - new .env will be generated

5. Compare with backup to ensure nothing was lost

## Future Enhancements

Planned features:
- [ ] Export/import configuration
- [ ] Configuration templates (dev, staging, prod)
- [ ] Batch testing (test all services at once)
- [ ] Configuration diff viewer
- [ ] Encrypted credential storage
- [ ] Multi-environment support
- [ ] Configuration versioning

## Support

For issues with the wizard:
- Check this documentation
- Review backend logs: `docker compose logs backend`
- Verify API endpoints are accessible
- Test credentials manually using CLI tools

## References

Based on best practices from:
- [React Wizard UI Design](https://lollypop.design/blog/2026/january/wizard-ui-design/)
- [AWS SDK for JavaScript Documentation](https://docs.aws.amazon.com/sdk-for-javascript/v3/developer-guide/)
- [Firebase Admin SDK Documentation](https://firebase.google.com/docs/admin/setup)
