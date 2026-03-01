import { useEffect, useState, useRef, useCallback } from 'react';
import {
  Box,
  Button,
  List,
  ListItem,
  ListItemButton,
  ListItemText,
  TextField,
  Typography,
  CircularProgress,
  Divider,
} from '@mui/material';
import { Add as AddIcon } from '@mui/icons-material';
import { useUIStore } from '@/store/uiStore';

interface Session {
  id: string;
  cwd: string;
  timestamp: number;
  slug: string;
  messageCount: number;
}

interface SessionsResponse {
  sessions: Session[];
  total: number;
  offset: number;
  limit: number;
  hasMore: boolean;
}

const PAGE_SIZE = 20;

export function ConversationList() {
  const [sessions, setSessions] = useState<Session[]>([]);
  const [filteredSessions, setFilteredSessions] = useState<Session[]>([]);
  const [loading, setLoading] = useState(true);
  const [loadingMore, setLoadingMore] = useState(false);
  const [searchQuery, setSearchQuery] = useState('');
  const [hasMore, setHasMore] = useState(true);
  const [offset, setOffset] = useState(0);
  const { currentSessionId, setCurrentSessionId } = useUIStore();

  const observerTarget = useRef<HTMLDivElement>(null);

  // Initial load
  useEffect(() => {
    fetchSessions(0, true);
  }, []);

  // Filter sessions based on search query
  useEffect(() => {
    if (searchQuery.trim() === '') {
      setFilteredSessions(sessions);
    } else {
      const query = searchQuery.toLowerCase();
      const filtered = sessions.filter(
        (session) =>
          session.slug.toLowerCase().includes(query) ||
          session.cwd.toLowerCase().includes(query)
      );
      setFilteredSessions(filtered);
    }
  }, [searchQuery, sessions]);

  // Infinite scroll observer
  useEffect(() => {
    if (!hasMore || loadingMore || searchQuery) return;

    const observer = new IntersectionObserver(
      (entries) => {
        if (entries[0].isIntersecting) {
          loadMore();
        }
      },
      { threshold: 0.1 }
    );

    const target = observerTarget.current;
    if (target) {
      observer.observe(target);
    }

    return () => {
      if (target) {
        observer.unobserve(target);
      }
    };
  }, [hasMore, loadingMore, searchQuery, offset]);

  const fetchSessions = async (
    fetchOffset: number,
    reset: boolean = false
  ) => {
    try {
      const apiUrl = import.meta.env.PROD
        ? `/api/sessions?offset=${fetchOffset}&limit=${PAGE_SIZE}`
        : `http://localhost:3737/api/sessions?offset=${fetchOffset}&limit=${PAGE_SIZE}`;

      const response = await fetch(apiUrl);
      const data: SessionsResponse = await response.json();

      if (reset) {
        setSessions(data.sessions);
      } else {
        setSessions((prev) => [...prev, ...data.sessions]);
      }

      setHasMore(data.hasMore);
      setOffset(fetchOffset + data.sessions.length);
      setLoading(false);
      setLoadingMore(false);
    } catch (error) {
      console.error('Failed to fetch sessions:', error);
      setLoading(false);
      setLoadingMore(false);
    }
  };

  const loadMore = useCallback(() => {
    if (!hasMore || loadingMore) return;

    setLoadingMore(true);
    fetchSessions(offset);
  }, [offset, hasMore, loadingMore]);

  const handleNewConversation = () => {
    // TODO: Open new conversation dialog
    console.log('New conversation clicked');
  };

  const handleSessionClick = (sessionId: string) => {
    setCurrentSessionId(sessionId);
  };

  const formatTimestamp = (timestamp: number) => {
    if (!timestamp) return 'Unknown time';
    const date = new Date(timestamp);
    const now = new Date();
    const diffMs = now.getTime() - date.getTime();
    const diffMins = Math.floor(diffMs / 60000);
    const diffHours = Math.floor(diffMs / 3600000);
    const diffDays = Math.floor(diffMs / 86400000);

    if (diffMins < 1) return 'Just now';
    if (diffMins < 60) return `${diffMins}m ago`;
    if (diffHours < 24) return `${diffHours}h ago`;
    if (diffDays < 7) return `${diffDays}d ago`;
    return date.toLocaleDateString();
  };

  return (
    <Box
      sx={{
        display: 'flex',
        flexDirection: 'column',
        height: '100%',
        overflow: 'hidden',
      }}
    >
      {/* Header with New Conversation Button */}
      <Box sx={{ p: 2 }}>
        <Button
          variant="contained"
          startIcon={<AddIcon />}
          fullWidth
          onClick={handleNewConversation}
          sx={{ mb: 2 }}
        >
          New Conversation
        </Button>

        <TextField
          fullWidth
          size="small"
          placeholder="Search conversations..."
          value={searchQuery}
          onChange={(e) => setSearchQuery(e.target.value)}
        />
      </Box>

      <Divider />

      {/* Session List */}
      <Box sx={{ flexGrow: 1, overflow: 'auto' }}>
        {loading ? (
          <Box
            sx={{
              display: 'flex',
              justifyContent: 'center',
              alignItems: 'center',
              height: '100%',
            }}
          >
            <CircularProgress />
          </Box>
        ) : filteredSessions.length === 0 ? (
          <Box sx={{ p: 3, textAlign: 'center' }}>
            <Typography variant="body2" color="text.secondary">
              {searchQuery
                ? 'No conversations found'
                : 'No conversations yet'}
            </Typography>
          </Box>
        ) : (
          <>
            <List sx={{ p: 0 }}>
              {filteredSessions.map((session) => (
                <ListItem key={session.id} disablePadding>
                  <ListItemButton
                    selected={currentSessionId === session.id}
                    onClick={() => handleSessionClick(session.id)}
                    sx={{
                      flexDirection: 'column',
                      alignItems: 'flex-start',
                      py: 1.5,
                      px: 2,
                    }}
                  >
                    <Typography
                      variant="subtitle2"
                      sx={{
                        fontWeight: 500,
                        mb: 0.5,
                        overflow: 'hidden',
                        textOverflow: 'ellipsis',
                        whiteSpace: 'nowrap',
                        width: '100%',
                      }}
                    >
                      {session.slug}
                    </Typography>

                    {session.cwd && (
                      <Typography
                        variant="caption"
                        color="text.secondary"
                        sx={{
                          overflow: 'hidden',
                          textOverflow: 'ellipsis',
                          whiteSpace: 'nowrap',
                          width: '100%',
                          mb: 0.5,
                        }}
                      >
                        {session.cwd}
                      </Typography>
                    )}

                    <Box
                      sx={{
                        display: 'flex',
                        justifyContent: 'space-between',
                        width: '100%',
                      }}
                    >
                      <Typography variant="caption" color="text.secondary">
                        {session.messageCount} messages
                      </Typography>
                      <Typography variant="caption" color="text.secondary">
                        {formatTimestamp(session.timestamp)}
                      </Typography>
                    </Box>
                  </ListItemButton>
                </ListItem>
              ))}
            </List>

            {/* Loading more indicator */}
            {!searchQuery && hasMore && (
              <Box
                ref={observerTarget}
                sx={{
                  display: 'flex',
                  justifyContent: 'center',
                  p: 2,
                }}
              >
                {loadingMore ? (
                  <CircularProgress size={24} />
                ) : (
                  <Typography variant="caption" color="text.secondary">
                    Scroll for more...
                  </Typography>
                )}
              </Box>
            )}
          </>
        )}
      </Box>

      {/* Footer Stats */}
      <Divider />
      <Box sx={{ p: 1.5 }}>
        <Typography variant="caption" color="text.secondary">
          {searchQuery
            ? `${filteredSessions.length} of ${sessions.length} conversations`
            : `${sessions.length} conversations${hasMore ? ' (loading more...)' : ''}`}
        </Typography>
      </Box>
    </Box>
  );
}
