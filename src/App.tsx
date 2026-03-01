import { ThemeProvider, CssBaseline, Box } from '@mui/material';
import { lightTheme, darkTheme } from './theme';
import { useUIStore } from './store/uiStore';
import { AppLayout } from './components/Layout/AppLayout';
import { ConversationList } from './components/Conversation/ConversationList';
import { ConversationView } from './components/Conversation/ConversationView';

function App() {
  const { darkMode } = useUIStore();

  return (
    <ThemeProvider theme={darkMode ? darkTheme : lightTheme}>
      <CssBaseline />
      <Box sx={{ display: 'flex', height: '100vh', overflow: 'hidden' }}>
        {/* Layout with Sidebar */}
        <AppLayout>
          <ConversationList />
        </AppLayout>

        {/* Main Content Area */}
        <Box
          component="main"
          sx={{
            flexGrow: 1,
            display: 'flex',
            flexDirection: 'column',
            height: '100vh',
            overflow: 'hidden',
          }}
        >
          {/* Toolbar spacer */}
          <Box sx={{ height: 64 }} />

          {/* Conversation View */}
          <ConversationView />
        </Box>
      </Box>
    </ThemeProvider>
  );
}

export default App;
