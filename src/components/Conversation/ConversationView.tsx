import { Box, Typography } from '@mui/material';
import { useUIStore } from '@/store/uiStore';

export function ConversationView() {
  const { currentSessionId } = useUIStore();

  if (!currentSessionId) {
    return (
      <Box
        sx={{
          display: 'flex',
          flexDirection: 'column',
          alignItems: 'center',
          justifyContent: 'center',
          height: '100%',
          gap: 2,
          p: 4,
        }}
      >
        <Typography variant="h4" color="text.secondary">
          Welcome to Claude Code WebUI
        </Typography>
        <Typography variant="body1" color="text.secondary">
          Select a conversation from the sidebar or create a new one
        </Typography>
      </Box>
    );
  }

  return (
    <Box
      sx={{
        display: 'flex',
        flexDirection: 'column',
        height: '100%',
        overflow: 'hidden',
      }}
    >
      {/* Messages Area */}
      <Box
        sx={{
          flexGrow: 1,
          overflow: 'auto',
          p: 3,
        }}
      >
        <Typography variant="body2" color="text.secondary">
          Session ID: {currentSessionId}
        </Typography>
        <Typography variant="body2" color="text.secondary" sx={{ mt: 2 }}>
          Messages will be displayed here...
        </Typography>
      </Box>

      {/* Input Panel */}
      <Box
        sx={{
          borderTop: 1,
          borderColor: 'divider',
          p: 2,
        }}
      >
        <Typography variant="body2" color="text.secondary">
          Input panel coming soon...
        </Typography>
      </Box>
    </Box>
  );
}
