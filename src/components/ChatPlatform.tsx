import React, { useState, useEffect, useRef } from 'react';
import { Send, Users, Image, Download, LogOut, Menu, X, User, Search, AlertCircle } from 'lucide-react';

const ChatPlatform = () => {
  const [currentUser, setCurrentUser] = useState(null);
  const [isLogin, setIsLogin] = useState(true);
  const [loginForm, setLoginForm] = useState({ username: '', password: '' });
  const [registerForm, setRegisterForm] = useState({ username: '', email: '', password: '' });
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState('');
  const [showReset, setShowReset] = useState(false);
  
  const [users, setUsers] = useState([]);
  const [conversations, setConversations] = useState([]);
  const [currentConversation, setCurrentConversation] = useState(null);
  const [messages, setMessages] = useState({});
  const [newMessage, setNewMessage] = useState('');
  const [searchQuery, setSearchQuery] = useState('');
  const [showSidebar, setShowSidebar] = useState(true);
  const [showCreateGroup, setShowCreateGroup] = useState(false);
  const [groupForm, setGroupForm] = useState({ name: '', members: [] });
  
  const messageEndRef = useRef(null);
  const fileInputRef = useRef(null);
  const pollIntervalRef = useRef(null);

  useEffect(() => {
    loadUsers();
  }, []);

  useEffect(() => {
    if (currentUser) {
      loadConversations();
      pollIntervalRef.current = setInterval(() => {
        loadConversations();
        if (currentConversation) {
          loadMessages(currentConversation.id);
        }
      }, 2000);

      return () => {
        if (pollIntervalRef.current) {
          clearInterval(pollIntervalRef.current);
        }
      };
    }
  }, [currentUser, currentConversation]);

  useEffect(() => {
    messageEndRef.current?.scrollIntoView({ behavior: 'smooth' });
  }, [messages, currentConversation]);

  const loadUsers = async () => {
    try {
      const result = await window.storage.get('chat_users', true);
      if (result && result.value) {
        const parsed = JSON.parse(result.value);
        setUsers(Array.isArray(parsed) ? parsed : []);
      } else {
        setUsers([]);
      }
    } catch (error) {
      console.log('No users found yet or error loading:', error);
      setUsers([]);
    }
  };

  const saveUsers = async (usersList) => {
    try {
      if (!Array.isArray(usersList)) {
        throw new Error('Invalid users list');
      }
      const result = await window.storage.set('chat_users', JSON.stringify(usersList), true);
      if (result) {
        setUsers(usersList);
        return true;
      }
      return false;
    } catch (error) {
      console.error('Failed to save users:', error);
      setError('Storage failed: ' + (error.message || 'Unknown error'));
      return false;
    }
  };

  const handleDemoMode = () => {
    const demoUser = {
      id: 'demo_' + Date.now().toString(),
      username: 'Demo User ' + Math.floor(Math.random() * 1000),
      email: 'demo@example.com',
      password: 'demo',
      online: true,
      lastSeen: new Date().toISOString(),
      createdAt: new Date().toISOString(),
      isDemo: true
    };
    setCurrentUser(demoUser);
  };

  const resetApp = async () => {
    try {
      const result = await window.storage.list('', true);
      if (result && result.keys) {
        for (const key of result.keys) {
          try {
            await window.storage.delete(key, true);
          } catch (err) {
            console.log('Error deleting key:', key);
          }
        }
      }
      setUsers([]);
      setConversations([]);
      setMessages({});
      setCurrentUser(null);
      setError('');
      setShowReset(false);
      alert('App reset successfully! You can now register fresh.');
    } catch (error) {
      console.error('Reset failed:', error);
      setError('Reset failed. Please refresh the page manually.');
    }
  };

  const handleAuth = async () => {
    setLoading(true);
    setError('');
    
    try {
      if (isLogin) {
        // Validation
        if (!loginForm.username || !loginForm.password) {
          setError('Please enter both username and password');
          setLoading(false);
          return;
        }

        if (loginForm.username.length < 3) {
          setError('Username must be at least 3 characters');
          setLoading(false);
          return;
        }

        const result = await window.storage.get('chat_users', true);
        const existingUsers = result ? JSON.parse(result.value) : [];
        
        if (existingUsers.length === 0) {
          setError('No users registered yet. Please register first!');
          setLoading(false);
          return;
        }

        const userByUsername = existingUsers.find(u => u.username === loginForm.username);
        
        if (!userByUsername) {
          setError(`Username "${loginForm.username}" not found. Please check spelling or register.`);
          setLoading(false);
          return;
        }

        if (userByUsername.password !== loginForm.password) {
          setError('Incorrect password. Please try again.');
          setLoading(false);
          return;
        }
        
        const updatedUser = { ...userByUsername, online: true, lastSeen: new Date().toISOString() };
        const updatedUsers = existingUsers.map(u => u.id === userByUsername.id ? updatedUser : u);
        await saveUsers(updatedUsers);
        setCurrentUser(updatedUser);
        setLoginForm({ username: '', password: '' });
        
      } else {
        // Registration validation
        if (!registerForm.username || !registerForm.email || !registerForm.password) {
          setError('Please fill in all fields');
          setLoading(false);
          return;
        }

        if (registerForm.username.length < 3) {
          setError('Username must be at least 3 characters long');
          setLoading(false);
          return;
        }

        if (registerForm.username.length > 20) {
          setError('Username must be less than 20 characters');
          setLoading(false);
          return;
        }

        if (registerForm.username.includes(' ')) {
          setError('Username cannot contain spaces');
          setLoading(false);
          return;
        }

        if (!registerForm.email.includes('@') || !registerForm.email.includes('.')) {
          setError('Please enter a valid email address');
          setLoading(false);
          return;
        }

        if (registerForm.password.length < 4) {
          setError('Password must be at least 4 characters long');
          setLoading(false);
          return;
        }

        let existingUsers = [];
        try {
          const result = await window.storage.get('chat_users', true);
          existingUsers = result && result.value ? JSON.parse(result.value) : [];
          if (!Array.isArray(existingUsers)) {
            existingUsers = [];
          }
        } catch (err) {
          console.log('No existing users or error:', err);
          existingUsers = [];
        }
        
        if (existingUsers.find(u => u.username === registerForm.username)) {
          setError(`Username "${registerForm.username}" is already taken. Please choose another.`);
          setLoading(false);
          return;
        }

        if (existingUsers.find(u => u.email === registerForm.email)) {
          setError('This email is already registered. Please login instead.');
          setLoading(false);
          return;
        }

        const newUser = {
          id: Date.now().toString(),
          username: registerForm.username,
          email: registerForm.email,
          password: registerForm.password,
          online: true,
          lastSeen: new Date().toISOString(),
          createdAt: new Date().toISOString()
        };

        const saved = await saveUsers([...existingUsers, newUser]);
        if (!saved) {
          setError('Failed to save user. Try demo mode or reset the app.');
          setLoading(false);
          return;
        }
        
        setCurrentUser(newUser);
        setRegisterForm({ username: '', email: '', password: '' });
      }
    } catch (error) {
      console.error('Auth error:', error);
      const errorMsg = error.message || 'Unknown error';
      setError('Error: ' + errorMsg + ' - Try demo mode or reset the app.');
    }
    
    setLoading(false);
  };

  const loadConversations = async () => {
    if (!currentUser) return;
    
    try {
      const result = await window.storage.list('conv_', true);
      if (result && result.keys) {
        const convPromises = result.keys.map(async (key) => {
          try {
            const convResult = await window.storage.get(key, true);
            if (convResult) {
              const conv = JSON.parse(convResult.value);
              if (conv.participants.includes(currentUser.id)) {
                return conv;
              }
            }
          } catch (err) {
            console.log('Error loading conversation:', err);
          }
          return null;
        });
        
        const allConvs = (await Promise.all(convPromises)).filter(c => c !== null);
        setConversations(allConvs.sort((a, b) => 
          new Date(b.lastMessageTime) - new Date(a.lastMessageTime)
        ));
      }
    } catch (error) {
      console.error('Failed to load conversations:', error);
    }
  };

  const loadMessages = async (convId) => {
    try {
      const result = await window.storage.get('messages_' + convId, true);
      if (result) {
        const msgs = JSON.parse(result.value);
        setMessages(prev => ({ ...prev, [convId]: msgs }));
      }
    } catch (error) {
      console.log('No messages found for this conversation');
    }
  };

  const handleSendMessage = async () => {
    if (!newMessage.trim() || !currentConversation) return;

    const message = {
      id: Date.now().toString(),
      senderId: currentUser.id,
      senderName: currentUser.username,
      text: newMessage,
      timestamp: new Date().toISOString(),
      delivered: true,
      read: false
    };

    const convId = currentConversation.id;
    const currentMsgs = messages[convId] || [];
    const updatedMsgs = [...currentMsgs, message];

    try {
      await window.storage.set('messages_' + convId, JSON.stringify(updatedMsgs), true);
      
      const updatedConv = {
        ...currentConversation,
        lastMessage: message.text,
        lastMessageTime: message.timestamp
      };
      await window.storage.set(convId, JSON.stringify(updatedConv), true);

      setMessages(prev => ({ ...prev, [convId]: updatedMsgs }));
      setNewMessage('');
      await loadConversations();
    } catch (error) {
      console.error('Failed to send message:', error);
      setError('Failed to send message');
    }
  };

  const handleFileUpload = async (e) => {
    const file = e.target.files[0];
    if (!file || !currentConversation) return;

    const message = {
      id: Date.now().toString(),
      senderId: currentUser.id,
      senderName: currentUser.username,
      type: 'file',
      fileName: file.name,
      fileSize: (file.size / 1024).toFixed(2) + ' KB',
      fileType: file.type.startsWith('image/') ? 'image' : 'file',
      timestamp: new Date().toISOString(),
      delivered: true,
      read: false
    };

    const convId = currentConversation.id;
    const currentMsgs = messages[convId] || [];
    const updatedMsgs = [...currentMsgs, message];

    try {
      await window.storage.set('messages_' + convId, JSON.stringify(updatedMsgs), true);
      
      const updatedConv = {
        ...currentConversation,
        lastMessage: '📎 ' + file.name,
        lastMessageTime: message.timestamp
      };
      await window.storage.set(convId, JSON.stringify(updatedConv), true);

      setMessages(prev => ({ ...prev, [convId]: updatedMsgs }));
      await loadConversations();
    } catch (error) {
      console.error('Failed to upload file:', error);
    }
  };

  const createGroup = async () => {
    if (!groupForm.name.trim() || groupForm.members.length === 0) {
      setError('Please provide group name and select members');
      return;
    }

    const newGroup = {
      id: 'conv_group_' + Date.now(),
      type: 'group',
      name: groupForm.name,
      participants: [currentUser.id, ...groupForm.members],
      lastMessage: 'Group created',
      lastMessageTime: new Date().toISOString(),
      createdBy: currentUser.id,
      createdAt: new Date().toISOString()
    };

    try {
      await window.storage.set(newGroup.id, JSON.stringify(newGroup), true);
      await window.storage.set('messages_' + newGroup.id, JSON.stringify([]), true);
      
      setConversations([newGroup, ...conversations]);
      setShowCreateGroup(false);
      setGroupForm({ name: '', members: [] });
      setError('');
    } catch (error) {
      console.error('Failed to create group:', error);
      setError('Failed to create group');
    }
  };

  const startConversation = async (user) => {
    const convId = 'conv_direct_' + [currentUser.id, user.id].sort().join('_');
    
    try {
      const result = await window.storage.get(convId, true);
      let conversation;

      if (result) {
        conversation = JSON.parse(result.value);
      } else {
        conversation = {
          id: convId,
          type: 'direct',
          participants: [currentUser.id, user.id],
          name: user.username,
          lastMessage: 'Start chatting!',
          lastMessageTime: new Date().toISOString(),
          createdAt: new Date().toISOString()
        };
        await window.storage.set(convId, JSON.stringify(conversation), true);
        await window.storage.set('messages_' + convId, JSON.stringify([]), true);
      }

      setCurrentConversation(conversation);
      await loadConversations();
      await loadMessages(convId);
      setSearchQuery('');
    } catch (error) {
      console.error('Failed to start conversation:', error);
    }
  };

  const handleLogout = async () => {
    if (currentUser) {
      try {
        const result = await window.storage.get('chat_users', true);
        if (result) {
          const existingUsers = JSON.parse(result.value);
          const updatedUsers = existingUsers.map(u => 
            u.id === currentUser.id 
              ? { ...u, online: false, lastSeen: new Date().toISOString() }
              : u
          );
          await saveUsers(updatedUsers);
        }
      } catch (error) {
        console.error('Logout error:', error);
      }
    }
    setCurrentUser(null);
    setCurrentConversation(null);
    setMessages({});
    setConversations([]);
  };

  const formatTime = (dateString) => {
    const date = new Date(dateString);
    const now = new Date();
    const diff = now - date;
    if (diff < 60000) return 'Just now';
    if (diff < 3600000) return Math.floor(diff / 60000) + 'm ago';
    if (diff < 86400000) return date.toLocaleTimeString('en-US', { hour: '2-digit', minute: '2-digit' });
    return date.toLocaleDateString('en-US', { month: 'short', day: 'numeric' });
  };

  const handleKeyPress = (e, action) => {
    if (e.key === 'Enter') {
      e.preventDefault();
      action();
    }
  };

  if (!currentUser) {
    return (
      <div className="h-screen bg-gradient-to-br from-blue-50 to-indigo-100 flex items-center justify-center p-4">
        <div className="bg-white rounded-2xl shadow-2xl w-full max-w-md p-8">
          <div className="text-center mb-8">
            <div className="w-16 h-16 bg-indigo-600 rounded-full flex items-center justify-center mx-auto mb-4">
              <Users className="w-8 h-8 text-white" />
            </div>
            <h1 className="text-3xl font-bold text-gray-800">ChatConnect</h1>
            <p className="text-gray-600 mt-2">Real-time messaging platform</p>
            <div className="mt-3 p-2 bg-green-50 rounded-lg">
              <p className="text-xs text-green-700 font-medium">✓ Multi-user support enabled</p>
              <p className="text-xs text-green-600">Share this link with others to chat!</p>
            </div>
          </div>

          <div className="flex gap-2 mb-6">
            <button
              onClick={() => {
                setIsLogin(true);
                setError('');
              }}
              className={'flex-1 py-2 rounded-lg font-medium transition ' + (isLogin ? 'bg-indigo-600 text-white' : 'bg-gray-100 text-gray-600')}
            >
              Login
            </button>
            <button
              onClick={() => {
                setIsLogin(false);
                setError('');
              }}
              className={'flex-1 py-2 rounded-lg font-medium transition ' + (!isLogin ? 'bg-indigo-600 text-white' : 'bg-gray-100 text-gray-600')}
            >
              Register
            </button>
          </div>

          {error && (
            <div className="mb-4 p-3 bg-red-50 border border-red-200 rounded-lg flex items-center gap-2">
              <AlertCircle className="w-4 h-4 text-red-600" />
              <p className="text-sm text-red-600">{error}</p>
            </div>
          )}

          <div className="space-y-4">
            {isLogin ? (
              <>
                <input
                  type="text"
                  placeholder="Username"
                  value={loginForm.username}
                  onChange={(e) => setLoginForm({ ...loginForm, username: e.target.value })}
                  onKeyPress={(e) => handleKeyPress(e, handleAuth)}
                  className="w-full px-4 py-3 rounded-lg border border-gray-300 focus:border-indigo-500 focus:ring-2 focus:ring-indigo-200 outline-none transition"
                />
                <input
                  type="password"
                  placeholder="Password"
                  value={loginForm.password}
                  onChange={(e) => setLoginForm({ ...loginForm, password: e.target.value })}
                  onKeyPress={(e) => handleKeyPress(e, handleAuth)}
                  className="w-full px-4 py-3 rounded-lg border border-gray-300 focus:border-indigo-500 focus:ring-2 focus:ring-indigo-200 outline-none transition"
                />
              </>
            ) : (
              <>
                <input
                  type="text"
                  placeholder="Username"
                  value={registerForm.username}
                  onChange={(e) => setRegisterForm({ ...registerForm, username: e.target.value })}
                  onKeyPress={(e) => handleKeyPress(e, handleAuth)}
                  className="w-full px-4 py-3 rounded-lg border border-gray-300 focus:border-indigo-500 focus:ring-2 focus:ring-indigo-200 outline-none transition"
                />
                <input
                  type="email"
                  placeholder="Email"
                  value={registerForm.email}
                  onChange={(e) => setRegisterForm({ ...registerForm, email: e.target.value })}
                  onKeyPress={(e) => handleKeyPress(e, handleAuth)}
                  className="w-full px-4 py-3 rounded-lg border border-gray-300 focus:border-indigo-500 focus:ring-2 focus:ring-indigo-200 outline-none transition"
                />
                <input
                  type="password"
                  placeholder="Password"
                  value={registerForm.password}
                  onChange={(e) => setRegisterForm({ ...registerForm, password: e.target.value })}
                  onKeyPress={(e) => handleKeyPress(e, handleAuth)}
                  className="w-full px-4 py-3 rounded-lg border border-gray-300 focus:border-indigo-500 focus:ring-2 focus:ring-indigo-200 outline-none transition"
                />
              </>
            )}
            <button
              onClick={handleAuth}
              disabled={loading}
              className="w-full bg-indigo-600 text-white py-3 rounded-lg font-medium hover:bg-indigo-700 transition disabled:opacity-50"
            >
              {loading ? 'Processing...' : (isLogin ? 'Sign In' : 'Create Account')}
            </button>
          </div>

          <div className="mt-4 p-3 bg-blue-50 rounded-lg text-sm text-gray-600">
            <p className="font-semibold mb-1">💡 How it works:</p>
            <p>This app works offline! Data is stored in your browser and shared across all users of this artifact.</p>
          </div>
        </div>
      </div>
    );
  }

  const currentMessages = messages[currentConversation?.id] || [];
  const filteredUsers = users.filter(u => 
    u.id !== currentUser.id && 
    u.username.toLowerCase().includes(searchQuery.toLowerCase())
  );

  return (
    <div className="h-screen flex bg-gray-100">
      <div className={(showSidebar ? 'w-80' : 'w-0') + ' bg-white border-r border-gray-200 flex flex-col transition-all duration-300 overflow-hidden'}>
        <div className="p-4 border-b border-gray-200">
          <div className="flex items-center justify-between mb-4">
            <div className="flex items-center gap-3">
              <div className="w-10 h-10 bg-indigo-600 rounded-full flex items-center justify-center">
                <User className="w-5 h-5 text-white" />
              </div>
              <div>
                <h2 className="font-semibold text-gray-800">{currentUser.username}</h2>
                <span className="text-xs text-green-600 flex items-center gap-1">
                  <span className="w-2 h-2 bg-green-600 rounded-full"></span>
                  Online
                </span>
              </div>
            </div>
            <button
              onClick={handleLogout}
              className="p-2 hover:bg-gray-100 rounded-lg transition"
              title="Logout"
            >
              <LogOut className="w-5 h-5 text-gray-600" />
            </button>
          </div>
          
          <div className="relative mb-3">
            <Search className="absolute left-3 top-1/2 -translate-y-1/2 w-4 h-4 text-gray-400" />
            <input
              type="text"
              placeholder="Search users..."
              value={searchQuery}
              onChange={(e) => setSearchQuery(e.target.value)}
              className="w-full pl-10 pr-4 py-2 rounded-lg border border-gray-300 focus:border-indigo-500 outline-none text-sm"
            />
          </div>

          <button
            onClick={() => setShowCreateGroup(true)}
            className="w-full bg-indigo-600 text-white py-2 rounded-lg text-sm font-medium hover:bg-indigo-700 transition flex items-center justify-center gap-2"
          >
            <Users className="w-4 h-4" />
            Create Group
          </button>
        </div>

        <div className="flex-1 overflow-y-auto">
          {searchQuery ? (
            <div className="p-2">
              <p className="text-xs font-semibold text-gray-500 px-3 py-2">SEARCH RESULTS ({filteredUsers.length})</p>
              {filteredUsers.length > 0 ? (
                filteredUsers.map(user => (
                  <button
                    key={user.id}
                    onClick={() => startConversation(user)}
                    className="w-full p-3 hover:bg-gray-50 rounded-lg transition text-left flex items-center gap-3"
                  >
                    <div className="w-10 h-10 bg-gray-300 rounded-full flex items-center justify-center">
                      <User className="w-5 h-5 text-gray-600" />
                    </div>
                    <div className="flex-1 min-w-0">
                      <p className="font-medium text-gray-800 truncate">{user.username}</p>
                      <p className="text-xs text-gray-500">{user.email}</p>
                    </div>
                    {user.online && <span className="w-2 h-2 bg-green-600 rounded-full"></span>}
                  </button>
                ))
              ) : (
                <p className="text-center text-gray-500 text-sm py-4">No users found</p>
              )}
            </div>
          ) : (
            <div className="p-2">
              <p className="text-xs font-semibold text-gray-500 px-3 py-2">CONVERSATIONS</p>
              {conversations.length > 0 ? (
                conversations.map(conv => (
                  <button
                    key={conv.id}
                    onClick={() => {
                      setCurrentConversation(conv);
                      loadMessages(conv.id);
                    }}
                    className={'w-full p-3 rounded-lg transition text-left flex items-center gap-3 ' + (currentConversation?.id === conv.id ? 'bg-indigo-50' : 'hover:bg-gray-50')}
                  >
                    <div className="w-10 h-10 bg-gray-300 rounded-full flex items-center justify-center">
                      {conv.type === 'group' ? (
                        <Users className="w-5 h-5 text-gray-600" />
                      ) : (
                        <User className="w-5 h-5 text-gray-600" />
                      )}
                    </div>
                    <div className="flex-1 min-w-0">
                      <div className="flex items-center justify-between mb-1">
                        <p className="font-medium text-gray-800 truncate">{conv.name}</p>
                        <span className="text-xs text-gray-500">{formatTime(conv.lastMessageTime)}</span>
                      </div>
                      <p className="text-sm text-gray-600 truncate">{conv.lastMessage}</p>
                    </div>
                  </button>
                ))
              ) : (
                <p className="text-center text-gray-500 text-sm py-4">No conversations yet. Search for users to start chatting!</p>
              )}
            </div>
          )}
        </div>
      </div>

      <div className="flex-1 flex flex-col">
        {currentConversation ? (
          <>
            <div className="bg-white border-b border-gray-200 p-4 flex items-center justify-between">
              <div className="flex items-center gap-3">
                <button
                  onClick={() => setShowSidebar(!showSidebar)}
                  className="p-2 hover:bg-gray-100 rounded-lg transition"
                >
                  {showSidebar ? <X className="w-5 h-5" /> : <Menu className="w-5 h-5" />}
                </button>
                <div className="w-10 h-10 bg-gray-300 rounded-full flex items-center justify-center">
                  {currentConversation.type === 'group' ? (
                    <Users className="w-5 h-5 text-gray-600" />
                  ) : (
                    <User className="w-5 h-5 text-gray-600" />
                  )}
                </div>
                <div>
                  <h3 className="font-semibold text-gray-800">{currentConversation.name}</h3>
                  <p className="text-xs text-gray-500">
                    {currentConversation.type === 'group' 
                      ? currentConversation.participants.length + ' members'
                      : 'Click to view profile'
                    }
                  </p>
                </div>
              </div>
              <div className="flex gap-2">
                <span className="text-xs text-green-600 bg-green-50 px-3 py-1 rounded-full font-medium">
                  ● Live
                </span>
              </div>
            </div>

            <div className="flex-1 overflow-y-auto p-4 space-y-4 bg-gray-50">
              {currentMessages.length > 0 ? (
                currentMessages.map((msg) => {
                  const isOwn = msg.senderId === currentUser.id;
                  
                  return (
                    <div key={msg.id} className={'flex ' + (isOwn ? 'justify-end' : 'justify-start')}>
                      <div className={'max-w-md ' + (isOwn ? 'items-end' : 'items-start') + ' flex flex-col gap-1'}>
                        {!isOwn && (
                          <span className="text-xs text-gray-500 px-2">{msg.senderName}</span>
                        )}
                        <div className={'rounded-2xl px-4 py-2 ' + (isOwn ? 'bg-indigo-600 text-white' : 'bg-white text-gray-800')}>
                          {msg.type === 'file' ? (
                            <div className="flex items-center gap-3">
                              {msg.fileType === 'image' ? (
                                <Image className="w-5 h-5" />
                              ) : (
                                <Download className="w-5 h-5" />
                              )}
                              <div>
                                <p className="font-medium">{msg.fileName}</p>
                                <p className="text-xs opacity-75">{msg.fileSize}</p>
                              </div>
                            </div>
                          ) : (
                            <p>{msg.text}</p>
                          )}
                        </div>
                        <span className="text-xs text-gray-500 px-2">
                          {formatTime(msg.timestamp)} {msg.delivered && '✓'}
                        </span>
                      </div>
                    </div>
                  );
                })
              ) : (
                <div className="flex items-center justify-center h-full text-gray-400">
                  <p>No messages yet. Start the conversation!</p>
                </div>
              )}
              <div ref={messageEndRef} />
            </div>

            <div className="bg-white border-t border-gray-200 p-4">
              <div className="flex items-center gap-2">
                <input
                  type="file"
                  ref={fileInputRef}
                  onChange={handleFileUpload}
                  className="hidden"
                />
                <button
                  onClick={() => fileInputRef.current?.click()}
                  className="p-2 hover:bg-gray-100 rounded-lg transition"
                  title="Upload file"
                >
                  <Image className="w-5 h-5 text-gray-600" />
                </button>
                <input
                  type="text"
                  value={newMessage}
                  onChange={(e) => setNewMessage(e.target.value)}
                  onKeyPress={(e) => handleKeyPress(e, handleSendMessage)}
                  placeholder="Type a message..."
                  className="flex-1 px-4 py-2 rounded-lg border border-gray-300 focus:border-indigo-500 focus:ring-2 focus:ring-indigo-200 outline-none"
                />
                <button
                  onClick={handleSendMessage}
                  className="bg-indigo-600 text-white p-2 rounded-lg hover:bg-indigo-700 transition"
                  title="Send message"
                >
                  <Send className="w-5 h-5" />
                </button>
              </div>
            </div>
          </>
        ) : (
          <div className="flex-1 flex items-center justify-center text-gray-500">
            <div className="text-center">
              <Users className="w-16 h-16 mx-auto mb-4 text-gray-300" />
              <p className="text-xl font-medium mb-2">Welcome to ChatConnect!</p>
              <p className="text-gray-400">Search for users and start a conversation</p>
            </div>
          </div>
        )}
      </div>

      {showCreateGroup && (
        <div className="fixed inset-0 bg-black bg-opacity-50 flex items-center justify-center p-4 z-50">
          <div className="bg-white rounded-2xl p-6 w-full max-w-md">
            <h3 className="text-xl font-bold mb-4">Create Group</h3>
            
            {error && (
              <div className="mb-4 p-2 bg-red-50 rounded-lg text-sm text-red-600">
                {error}
              </div>
            )}
            
            <input
              type="text"
              placeholder="Group name"
              value={groupForm.name}
              onChange={(e) => setGroupForm({ ...groupForm, name: e.target.value })}
              className="w-full px-4 py-2 rounded-lg border border-gray-300 focus:border-indigo-500 outline-none mb-4"
            />
            <p className="text-sm font-medium text-gray-700 mb-2">Select Members:</p>
            <div className="space-y-2 mb-4 max-h-48 overflow-y-auto">
              {users.filter(u => u.id !== currentUser.id).map(user => (
                <label key={user.id} className="flex items-center gap-3 p-2 hover:bg-gray-50 rounded-lg cursor-pointer">
                  <input
                    type="checkbox"
                    checked={groupForm.members.includes(user.id)}
                    onChange={(e) => {
                      if (e.target.checked) {
                        setGroupForm({ ...groupForm, members: [...groupForm.members, user.id] });
                      } else {
                        setGroupForm({ ...groupForm, members: groupForm.members.filter(id => id !== user.id) });
                      }
                    }}
                    className="w-4 h-4"
                  />
                  <span>{user.username}</span>
                </label>
              ))}
            </div>
            <div className="flex gap-2">
              <button
                onClick={() => {
                  setShowCreateGroup(false);
                  setError('');
                }}
                className="flex-1 py-2 rounded-lg border border-gray-300 hover:bg-gray-50 transition"
              >
                Cancel
              </button>
              <button
                onClick={createGroup}
                className="flex-1 py-2 rounded-lg bg-indigo-600 text-white hover:bg-indigo-700 transition"
              >
                Create
              </button>
            </div>
          </div>
        </div>
      )}
    </div>
  );
};

export default ChatPlatform;