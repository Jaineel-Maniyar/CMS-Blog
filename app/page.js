"use client";

import { useState, useEffect } from 'react';
import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from '@/components/ui/card';
import { Tabs, TabsContent, TabsList, TabsTrigger } from '@/components/ui/tabs';
import { Dialog, DialogContent, DialogHeader, DialogTitle, DialogTrigger } from '@/components/ui/dialog';
import { Label } from '@/components/ui/label';
import { Badge } from '@/components/ui/badge';
import { ScrollArea } from '@/components/ui/scroll-area';
import { Separator } from '@/components/ui/separator';
import { Textarea } from '@/components/ui/textarea';
import { useToast } from '@/hooks/use-toast';
import { 
  PenSquare, 
  LogIn, 
  LogOut, 
  Eye, 
  Heart, 
  MessageSquare, 
  BarChart3,
  Trash2,
  Edit,
  Plus
} from 'lucide-react';
import dynamic from 'next/dynamic';

// Import Editor dynamically to avoid SSR issues
const EditorComponent = dynamic(() => import('@/components/EditorComponent'), {
  ssr: false,
  loading: () => <div className="p-4">Loading editor...</div>
});

export default function App() {
  const [user, setUser] = useState(null);
  const [posts, setPosts] = useState([]);
  const [selectedPost, setSelectedPost] = useState(null);
  const [comments, setComments] = useState([]);
  const [analytics, setAnalytics] = useState(null);
  const [isLoginOpen, setIsLoginOpen] = useState(false);
  const [isRegisterOpen, setIsRegisterOpen] = useState(false);
  const [isEditorOpen, setIsEditorOpen] = useState(false);
  const [editingPost, setEditingPost] = useState(null);
  const [loading, setLoading] = useState(false);
  const { toast } = useToast();

  // Auth forms
  const [loginForm, setLoginForm] = useState({ email: '', password: '' });
  const [registerForm, setRegisterForm] = useState({ 
    username: '', 
    email: '', 
    password: '',
    fullName: '' 
  });

  useEffect(() => {
    // Check for stored token
    const token = localStorage.getItem('token');
    if (token) {
      fetchProfile(token);
    }
    fetchPosts();
  }, []);

  const fetchProfile = async (token) => {
    try {
      const res = await fetch('/api/auth/profile', {
        headers: { 'Authorization': `Bearer ${token}` }
      });
      if (res.ok) {
        const data = await res.json();
        setUser(data);
        localStorage.setItem('token', token);
      } else {
        localStorage.removeItem('token');
      }
    } catch (error) {
      console.error('Failed to fetch profile:', error);
    }
  };

  const handleLogin = async (e) => {
    e.preventDefault();
    setLoading(true);
    try {
      const res = await fetch('/api/auth/login', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify(loginForm)
      });
      
      const data = await res.json();
      
      if (res.ok) {
        setUser(data.user);
        localStorage.setItem('token', data.token);
        setIsLoginOpen(false);
        setLoginForm({ email: '', password: '' });
        toast({ title: 'Welcome back!', description: `Logged in as ${data.user.username}` });
        fetchPosts();
      } else {
        toast({ title: 'Login failed', description: data.error, variant: 'destructive' });
      }
    } catch (error) {
      toast({ title: 'Error', description: 'Failed to login', variant: 'destructive' });
    }
    setLoading(false);
  };

  const handleRegister = async (e) => {
    e.preventDefault();
    setLoading(true);
    try {
      const res = await fetch('/api/auth/register', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify(registerForm)
      });
      
      const data = await res.json();
      
      if (res.ok) {
        setUser(data.user);
        localStorage.setItem('token', data.token);
        setIsRegisterOpen(false);
        setRegisterForm({ username: '', email: '', password: '', fullName: '' });
        toast({ title: 'Account created!', description: `Welcome ${data.user.username}` });
        fetchPosts();
      } else {
        toast({ title: 'Registration failed', description: data.error, variant: 'destructive' });
      }
    } catch (error) {
      toast({ title: 'Error', description: 'Failed to register', variant: 'destructive' });
    }
    setLoading(false);
  };

  const handleLogout = () => {
    setUser(null);
    localStorage.removeItem('token');
    toast({ title: 'Logged out', description: 'See you soon!' });
    fetchPosts();
  };

  const fetchPosts = async () => {
    try {
      const res = await fetch('/api/posts');
      if (res.ok) {
        const data = await res.json();
        setPosts(data.posts);
      }
    } catch (error) {
      console.error('Failed to fetch posts:', error);
    }
  };

  const fetchAnalytics = async () => {
    if (!user) return;
    
    try {
      const token = localStorage.getItem('token');
      const res = await fetch('/api/analytics', {
        headers: { 'Authorization': `Bearer ${token}` }
      });
      
      if (res.ok) {
        const data = await res.json();
        setAnalytics(data);
      }
    } catch (error) {
      console.error('Failed to fetch analytics:', error);
    }
  };

  const handleSavePost = async (postData) => {
    const token = localStorage.getItem('token');
    
    try {
      let res;
      if (editingPost) {
        // Update existing post
        res = await fetch(`/api/posts/${editingPost.postId}`, {
          method: 'PUT',
          headers: {
            'Content-Type': 'application/json',
            'Authorization': `Bearer ${token}`
          },
          body: JSON.stringify(postData)
        });
      } else {
        // Create new post
        res = await fetch('/api/posts', {
          method: 'POST',
          headers: {
            'Content-Type': 'application/json',
            'Authorization': `Bearer ${token}`
          },
          body: JSON.stringify(postData)
        });
      }
      
      if (res.ok) {
        toast({ 
          title: editingPost ? 'Post updated!' : 'Post published!', 
          description: 'Your post is now live' 
        });
        setIsEditorOpen(false);
        setEditingPost(null);
        fetchPosts();
      } else {
        const data = await res.json();
        toast({ title: 'Failed to save post', description: data.error, variant: 'destructive' });
      }
    } catch (error) {
      toast({ title: 'Error', description: 'Failed to save post', variant: 'destructive' });
    }
  };

  const handleDeletePost = async (postId) => {
    if (!confirm('Are you sure you want to delete this post?')) return;
    
    const token = localStorage.getItem('token');
    try {
      const res = await fetch(`/api/posts/${postId}`, {
        method: 'DELETE',
        headers: { 'Authorization': `Bearer ${token}` }
      });
      
      if (res.ok) {
        toast({ title: 'Post deleted', description: 'Post removed successfully' });
        fetchPosts();
        setSelectedPost(null);
      }
    } catch (error) {
      toast({ title: 'Error', description: 'Failed to delete post', variant: 'destructive' });
    }
  };

  const handleToggleLike = async (postId) => {
    if (!user) {
      toast({ title: 'Login required', description: 'Please login to like posts' });
      return;
    }
    
    const token = localStorage.getItem('token');
    try {
      const res = await fetch(`/api/posts/${postId}/like`, {
        method: 'POST',
        headers: { 'Authorization': `Bearer ${token}` }
      });
      
      if (res.ok) {
        fetchPosts();
        if (selectedPost?.postId === postId) {
          const postRes = await fetch(`/api/posts/${postId}`);
          const postData = await postRes.json();
          setSelectedPost(postData.post);
        }
      }
    } catch (error) {
      console.error('Failed to toggle like:', error);
    }
  };

  const viewPost = async (postId) => {
    try {
      const res = await fetch(`/api/posts/${postId}`);
      if (res.ok) {
        const data = await res.json();
        setSelectedPost(data.post);
        fetchComments(postId);
      }
    } catch (error) {
      console.error('Failed to view post:', error);
    }
  };

  const fetchComments = async (postId) => {
    try {
      const res = await fetch(`/api/posts/${postId}/comments`);
      if (res.ok) {
        const data = await res.json();
        setComments(data.comments);
      }
    } catch (error) {
      console.error('Failed to fetch comments:', error);
    }
  };

  const handleAddComment = async (content) => {
    if (!user) {
      toast({ title: 'Login required', description: 'Please login to comment' });
      return;
    }
    
    const token = localStorage.getItem('token');
    try {
      const res = await fetch(`/api/posts/${selectedPost.postId}/comments`, {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json',
          'Authorization': `Bearer ${token}`
        },
        body: JSON.stringify({ content })
      });
      
      if (res.ok) {
        fetchComments(selectedPost.postId);
        toast({ title: 'Comment added!' });
      }
    } catch (error) {
      toast({ title: 'Error', description: 'Failed to add comment', variant: 'destructive' });
    }
  };

  const renderContent = (content) => {
    if (!content || !content.blocks) return null;
    
    return content.blocks.map((block, index) => {
      switch (block.type) {
        case 'header':
          const HeadingTag = `h${block.data.level}`;
          return (
            <HeadingTag key={index} className={`font-bold mb-4 ${
              block.data.level === 1 ? 'text-4xl' : 
              block.data.level === 2 ? 'text-3xl' : 
              block.data.level === 3 ? 'text-2xl' : 'text-xl'
            }`}>
              {block.data.text}
            </HeadingTag>
          );
        
        case 'paragraph':
          return (
            <p key={index} className="mb-4 text-muted-foreground" 
               dangerouslySetInnerHTML={{ __html: block.data.text }} />
          );
        
        case 'list':
          const ListTag = block.data.style === 'ordered' ? 'ol' : 'ul';
          return (
            <ListTag key={index} className={`mb-4 ml-6 ${
              block.data.style === 'ordered' ? 'list-decimal' : 'list-disc'
            }`}>
              {block.data.items.map((item, i) => (
                <li key={i} className="mb-2" dangerouslySetInnerHTML={{ __html: item }} />
              ))}
            </ListTag>
          );
        
        case 'image':
          return (
            <div key={index} className="mb-6">
              <img 
                src={block.data.file.url} 
                alt={block.data.caption || 'Image'} 
                className="rounded-lg max-w-full h-auto"
              />
              {block.data.caption && (
                <p className="text-sm text-muted-foreground mt-2 text-center">
                  {block.data.caption}
                </p>
              )}
            </div>
          );
        
        case 'code':
          return (
            <pre key={index} className="bg-secondary p-4 rounded-lg mb-4 overflow-x-auto">
              <code>{block.data.code}</code>
            </pre>
          );
        
        case 'quote':
          return (
            <blockquote key={index} className="border-l-4 border-primary pl-4 mb-4 italic">
              {block.data.text}
              {block.data.caption && (
                <footer className="text-sm text-muted-foreground mt-2">
                  — {block.data.caption}
                </footer>
              )}
            </blockquote>
          );
        
        case 'checklist':
          return (
            <div key={index} className="mb-4">
              {block.data.items.map((item, i) => (
                <div key={i} className="flex items-center mb-2">
                  <input 
                    type="checkbox" 
                    checked={item.checked} 
                    readOnly 
                    className="mr-2"
                  />
                  <span className={item.checked ? 'line-through text-muted-foreground' : ''}>
                    {item.text}
                  </span>
                </div>
              ))}
            </div>
          );
        
        default:
          return null;
      }
    });
  };

  return (
    <div className="min-h-screen bg-background">
      {/* Header */}
      <header className="border-b sticky top-0 bg-background/95 backdrop-blur z-50">
        <div className="container mx-auto px-4 py-4 flex items-center justify-between">
          <div className="flex items-center gap-2">
            <PenSquare className="h-6 w-6 text-primary" />
            <h1 className="text-2xl font-bold">BlogCMS</h1>
          </div>
          
          <div className="flex items-center gap-2">
            {user ? (
              <>
                <span className="text-sm text-muted-foreground">
                  Welcome, <span className="font-medium text-foreground">{user.username}</span>
                </span>
                <Button 
                  variant="outline" 
                  size="sm"
                  onClick={() => {
                    setEditingPost(null);
                    setIsEditorOpen(true);
                  }}
                >
                  <Plus className="h-4 w-4 mr-2" />
                  New Post
                </Button>
                <Button variant="ghost" size="sm" onClick={handleLogout}>
                  <LogOut className="h-4 w-4 mr-2" />
                  Logout
                </Button>
              </>
            ) : (
              <>
                <Dialog open={isLoginOpen} onOpenChange={setIsLoginOpen}>
                  <DialogTrigger asChild>
                    <Button variant="outline" size="sm">
                      <LogIn className="h-4 w-4 mr-2" />
                      Login
                    </Button>
                  </DialogTrigger>
                  <DialogContent>
                    <DialogHeader>
                      <DialogTitle>Login to BlogCMS</DialogTitle>
                    </DialogHeader>
                    <form onSubmit={handleLogin} className="space-y-4">
                      <div>
                        <Label htmlFor="login-email">Email</Label>
                        <Input
                          id="login-email"
                          type="email"
                          value={loginForm.email}
                          onChange={(e) => setLoginForm({...loginForm, email: e.target.value})}
                          required
                        />
                      </div>
                      <div>
                        <Label htmlFor="login-password">Password</Label>
                        <Input
                          id="login-password"
                          type="password"
                          value={loginForm.password}
                          onChange={(e) => setLoginForm({...loginForm, password: e.target.value})}
                          required
                        />
                      </div>
                      <Button type="submit" className="w-full" disabled={loading}>
                        {loading ? 'Logging in...' : 'Login'}
                      </Button>
                    </form>
                  </DialogContent>
                </Dialog>
                
                <Dialog open={isRegisterOpen} onOpenChange={setIsRegisterOpen}>
                  <DialogTrigger asChild>
                    <Button size="sm">Register</Button>
                  </DialogTrigger>
                  <DialogContent>
                    <DialogHeader>
                      <DialogTitle>Create Account</DialogTitle>
                    </DialogHeader>
                    <form onSubmit={handleRegister} className="space-y-4">
                      <div>
                        <Label htmlFor="register-username">Username</Label>
                        <Input
                          id="register-username"
                          value={registerForm.username}
                          onChange={(e) => setRegisterForm({...registerForm, username: e.target.value})}
                          required
                        />
                      </div>
                      <div>
                        <Label htmlFor="register-fullname">Full Name</Label>
                        <Input
                          id="register-fullname"
                          value={registerForm.fullName}
                          onChange={(e) => setRegisterForm({...registerForm, fullName: e.target.value})}
                        />
                      </div>
                      <div>
                        <Label htmlFor="register-email">Email</Label>
                        <Input
                          id="register-email"
                          type="email"
                          value={registerForm.email}
                          onChange={(e) => setRegisterForm({...registerForm, email: e.target.value})}
                          required
                        />
                      </div>
                      <div>
                        <Label htmlFor="register-password">Password</Label>
                        <Input
                          id="register-password"
                          type="password"
                          value={registerForm.password}
                          onChange={(e) => setRegisterForm({...registerForm, password: e.target.value})}
                          required
                        />
                      </div>
                      <Button type="submit" className="w-full" disabled={loading}>
                        {loading ? 'Creating account...' : 'Register'}
                      </Button>
                    </form>
                  </DialogContent>
                </Dialog>
              </>
            )}
          </div>
        </div>
      </header>

      {/* Main Content */}
      <div className="container mx-auto px-4 py-8">
        <Tabs defaultValue="posts" className="w-full">
          <TabsList className="grid w-full max-w-md grid-cols-2 mb-8">
            <TabsTrigger value="posts">Posts</TabsTrigger>
            {user && (
              <TabsTrigger value="analytics" onClick={fetchAnalytics}>
                Analytics
              </TabsTrigger>
            )}
          </TabsList>

          {/* Posts Tab */}
          <TabsContent value="posts" className="space-y-6">
            {selectedPost ? (
              // Single Post View
              <Card>
                <CardHeader>
                  <div className="flex items-start justify-between">
                    <div className="flex-1">
                      <CardTitle className="text-3xl mb-2">{selectedPost.title}</CardTitle>
                      <CardDescription className="flex items-center gap-4">
                        <span>By {selectedPost.authorUsername}</span>
                        <span>•</span>
                        <span>{new Date(selectedPost.createdAt).toLocaleDateString()}</span>
                      </CardDescription>
                    </div>
                    <Button variant="ghost" onClick={() => setSelectedPost(null)}>
                      Back
                    </Button>
                  </div>
                  
                  {/* Post actions */}
                  <div className="flex items-center gap-4 mt-4">
                    <Button
                      variant="ghost"
                      size="sm"
                      onClick={() => handleToggleLike(selectedPost.postId)}
                    >
                      <Heart className={`h-4 w-4 mr-1 ${
                        selectedPost.likedBy?.includes(user?.userId) ? 'fill-red-500 text-red-500' : ''
                      }`} />
                      {selectedPost.likes || 0}
                    </Button>
                    <div className="flex items-center gap-1 text-sm text-muted-foreground">
                      <Eye className="h-4 w-4" />
                      {selectedPost.views || 0}
                    </div>
                    <div className="flex items-center gap-1 text-sm text-muted-foreground">
                      <MessageSquare className="h-4 w-4" />
                      {selectedPost.commentsCount || 0}
                    </div>
                    
                    {user?.userId === selectedPost.authorId && (
                      <>
                        <Button
                          variant="ghost"
                          size="sm"
                          onClick={() => {
                            setEditingPost(selectedPost);
                            setIsEditorOpen(true);
                          }}
                        >
                          <Edit className="h-4 w-4 mr-1" />
                          Edit
                        </Button>
                        <Button
                          variant="ghost"
                          size="sm"
                          onClick={() => handleDeletePost(selectedPost.postId)}
                        >
                          <Trash2 className="h-4 w-4 mr-1 text-destructive" />
                        </Button>
                      </>
                    )}
                  </div>
                </CardHeader>
                
                <CardContent className="prose max-w-none">
                  {renderContent(selectedPost.content)}
                </CardContent>

                <Separator className="my-6" />

                {/* Comments Section */}
                <CardContent>
                  <h3 className="text-xl font-bold mb-4">Comments ({comments.length})</h3>
                  
                  {user && (
                    <div className="mb-6">
                      <Textarea
                        placeholder="Add a comment..."
                        id="new-comment"
                        className="mb-2"
                      />
                      <Button
                        size="sm"
                        onClick={() => {
                          const textarea = document.getElementById('new-comment');
                          if (textarea.value.trim()) {
                            handleAddComment(textarea.value);
                            textarea.value = '';
                          }
                        }}
                      >
                        Post Comment
                      </Button>
                    </div>
                  )}

                  <ScrollArea className="h-[400px]">
                    <div className="space-y-4">
                      {comments.map((comment) => (
                        <div key={comment.commentId} className="border-b pb-4">
                          <div className="flex items-center gap-2 mb-2">
                            <span className="font-medium">{comment.authorUsername}</span>
                            <span className="text-sm text-muted-foreground">
                              {new Date(comment.createdAt).toLocaleDateString()}
                            </span>
                          </div>
                          <p className="text-sm">{comment.content}</p>
                        </div>
                      ))}
                      {comments.length === 0 && (
                        <p className="text-center text-muted-foreground py-8">
                          No comments yet. Be the first to comment!
                        </p>
                      )}
                    </div>
                  </ScrollArea>
                </CardContent>
              </Card>
            ) : (
              // Posts List
              <div className="grid gap-6 md:grid-cols-2 lg:grid-cols-3">
                {posts.map((post) => (
                  <Card key={post.postId} className="cursor-pointer hover:shadow-lg transition-shadow">
                    <CardHeader>
                      <CardTitle className="line-clamp-2">{post.title}</CardTitle>
                      <CardDescription>
                        By {post.authorUsername} • {new Date(post.createdAt).toLocaleDateString()}
                      </CardDescription>
                    </CardHeader>
                    <CardContent>
                      <div className="flex items-center justify-between text-sm text-muted-foreground mb-4">
                        <div className="flex items-center gap-3">
                          <span className="flex items-center gap-1">
                            <Heart className="h-4 w-4" />
                            {post.likes || 0}
                          </span>
                          <span className="flex items-center gap-1">
                            <Eye className="h-4 w-4" />
                            {post.views || 0}
                          </span>
                          <span className="flex items-center gap-1">
                            <MessageSquare className="h-4 w-4" />
                            {post.commentsCount || 0}
                          </span>
                        </div>
                      </div>
                      <Button 
                        variant="outline" 
                        className="w-full"
                        onClick={() => viewPost(post.postId)}
                      >
                        Read More
                      </Button>
                    </CardContent>
                  </Card>
                ))}
                
                {posts.length === 0 && (
                  <div className="col-span-full text-center py-12">
                    <p className="text-muted-foreground">No posts yet. Create the first one!</p>
                  </div>
                )}
              </div>
            )}
          </TabsContent>

          {/* Analytics Tab */}
          {user && (
            <TabsContent value="analytics">
              {analytics ? (
                <div className="space-y-6">
                  {/* Stats Cards */}
                  <div className="grid gap-4 md:grid-cols-4">
                    <Card>
                      <CardHeader className="pb-2">
                        <CardTitle className="text-sm font-medium">Total Posts</CardTitle>
                      </CardHeader>
                      <CardContent>
                        <div className="text-2xl font-bold">{analytics.analytics.totalPosts || 0}</div>
                      </CardContent>
                    </Card>
                    <Card>
                      <CardHeader className="pb-2">
                        <CardTitle className="text-sm font-medium">Total Views</CardTitle>
                      </CardHeader>
                      <CardContent>
                        <div className="text-2xl font-bold">{analytics.analytics.totalViews || 0}</div>
                      </CardContent>
                    </Card>
                    <Card>
                      <CardHeader className="pb-2">
                        <CardTitle className="text-sm font-medium">Total Likes</CardTitle>
                      </CardHeader>
                      <CardContent>
                        <div className="text-2xl font-bold">{analytics.analytics.totalLikes || 0}</div>
                      </CardContent>
                    </Card>
                    <Card>
                      <CardHeader className="pb-2">
                        <CardTitle className="text-sm font-medium">Total Comments</CardTitle>
                      </CardHeader>
                      <CardContent>
                        <div className="text-2xl font-bold">{analytics.analytics.totalComments || 0}</div>
                      </CardContent>
                    </Card>
                  </div>

                  {/* Top Posts */}
                  <div className="grid gap-6 md:grid-cols-2">
                    <Card>
                      <CardHeader>
                        <CardTitle>Top Posts by Views</CardTitle>
                      </CardHeader>
                      <CardContent>
                        <div className="space-y-4">
                          {analytics.topByViews.map((post, index) => (
                            <div key={post.postId} className="flex items-center justify-between">
                              <div className="flex-1">
                                <p className="font-medium line-clamp-1">{post.title}</p>
                                <p className="text-sm text-muted-foreground">
                                  {post.views} views
                                </p>
                              </div>
                              <Badge variant="outline">#{index + 1}</Badge>
                            </div>
                          ))}
                          {analytics.topByViews.length === 0 && (
                            <p className="text-center text-muted-foreground py-4">No posts yet</p>
                          )}
                        </div>
                      </CardContent>
                    </Card>

                    <Card>
                      <CardHeader>
                        <CardTitle>Top Posts by Likes</CardTitle>
                      </CardHeader>
                      <CardContent>
                        <div className="space-y-4">
                          {analytics.topByLikes.map((post, index) => (
                            <div key={post.postId} className="flex items-center justify-between">
                              <div className="flex-1">
                                <p className="font-medium line-clamp-1">{post.title}</p>
                                <p className="text-sm text-muted-foreground">
                                  {post.likes} likes
                                </p>
                              </div>
                              <Badge variant="outline">#{index + 1}</Badge>
                            </div>
                          ))}
                          {analytics.topByLikes.length === 0 && (
                            <p className="text-center text-muted-foreground py-4">No posts yet</p>
                          )}
                        </div>
                      </CardContent>
                    </Card>
                  </div>
                </div>
              ) : (
                <div className="text-center py-12">
                  <p className="text-muted-foreground">Loading analytics...</p>
                </div>
              )}
            </TabsContent>
          )}
        </Tabs>
      </div>

      {/* Editor Dialog */}
      <Dialog open={isEditorOpen} onOpenChange={setIsEditorOpen}>
        <DialogContent className="max-w-5xl max-h-[90vh] overflow-y-auto">
          <DialogHeader>
            <DialogTitle>{editingPost ? 'Edit Post' : 'Create New Post'}</DialogTitle>
          </DialogHeader>
          <EditorComponent 
            initialData={editingPost}
            onSave={handleSavePost}
            onCancel={() => {
              setIsEditorOpen(false);
              setEditingPost(null);
            }}
          />
        </DialogContent>
      </Dialog>
    </div>
  );
}
