import { NextResponse } from 'next/server';
import { getDatabase } from '@/lib/mongodb';
import { hashPassword, comparePassword, generateToken, getUserFromRequest } from '@/lib/auth';
import { v4 as uuidv4 } from 'uuid';
import cloudinary, { isCloudinaryConfigured } from '@/lib/cloudinary';

// Helper to create error response
function errorResponse(message, status = 400) {
  return NextResponse.json({ error: message }, { status });
}

// Helper to create success response
function successResponse(data, status = 200) {
  return NextResponse.json(data, { status });
}

// Auth Routes
async function handleRegister(req) {
  try {
    const body = await req.json();
    const { username, email, password, fullName } = body;

    if (!username || !email || !password) {
      return errorResponse('Username, email and password are required');
    }

    const db = await getDatabase();
    const users = db.collection('users');

    // Check if user exists
    const existingUser = await users.findOne({ $or: [{ email }, { username }] });
    if (existingUser) {
      return errorResponse('User already exists');
    }

    // Create user
    const userId = uuidv4();
    const hashedPassword = hashPassword(password);
    
    await users.insertOne({
      userId,
      username,
      email,
      fullName: fullName || username,
      password: hashedPassword,
      createdAt: new Date(),
      role: 'user'
    });

    const token = generateToken(userId, username);

    return successResponse({
      token,
      user: { userId, username, email, fullName: fullName || username }
    });
  } catch (error) {
    console.error('Register error:', error);
    return errorResponse('Registration failed', 500);
  }
}

async function handleLogin(req) {
  try {
    const body = await req.json();
    const { email, password } = body;

    if (!email || !password) {
      return errorResponse('Email and password are required');
    }

    const db = await getDatabase();
    const users = db.collection('users');

    const user = await users.findOne({ email });
    if (!user) {
      return errorResponse('Invalid credentials', 401);
    }

    const isValidPassword = comparePassword(password, user.password);
    if (!isValidPassword) {
      return errorResponse('Invalid credentials', 401);
    }

    const token = generateToken(user.userId, user.username);

    return successResponse({
      token,
      user: { 
        userId: user.userId, 
        username: user.username, 
        email: user.email,
        fullName: user.fullName 
      }
    });
  } catch (error) {
    console.error('Login error:', error);
    return errorResponse('Login failed', 500);
  }
}

async function handleGetProfile(req) {
  const user = getUserFromRequest(req);
  if (!user) {
    return errorResponse('Unauthorized', 401);
  }

  try {
    const db = await getDatabase();
    const users = db.collection('users');
    
    const userDoc = await users.findOne({ userId: user.userId }, { 
      projection: { password: 0 } 
    });
    
    if (!userDoc) {
      return errorResponse('User not found', 404);
    }

    return successResponse(userDoc);
  } catch (error) {
    console.error('Get profile error:', error);
    return errorResponse('Failed to get profile', 500);
  }
}

// Post Routes
async function handleCreatePost(req) {
  const user = getUserFromRequest(req);
  if (!user) {
    return errorResponse('Unauthorized', 401);
  }

  try {
    const body = await req.json();
    const { title, content, tags } = body;

    if (!title || !content) {
      return errorResponse('Title and content are required');
    }

    const db = await getDatabase();
    const posts = db.collection('posts');

    const postId = uuidv4();
    const post = {
      postId,
      title,
      content, // EditorJS content blocks
      tags: tags || [],
      authorId: user.userId,
      authorUsername: user.username,
      createdAt: new Date(),
      updatedAt: new Date(),
      published: true,
      views: 0,
      likes: 0,
      likedBy: [],
      commentsCount: 0
    };

    await posts.insertOne(post);

    return successResponse({ post }, 201);
  } catch (error) {
    console.error('Create post error:', error);
    return errorResponse('Failed to create post', 500);
  }
}

async function handleGetPosts(req) {
  try {
    const url = new URL(req.url);
    const page = parseInt(url.searchParams.get('page') || '1');
    const limit = parseInt(url.searchParams.get('limit') || '10');
    const authorId = url.searchParams.get('authorId');
    const tag = url.searchParams.get('tag');
    
    const db = await getDatabase();
    const posts = db.collection('posts');

    const query = { published: true };
    if (authorId) query.authorId = authorId;
    if (tag) query.tags = tag;

    const total = await posts.countDocuments(query);
    const postsList = await posts
      .find(query)
      .sort({ createdAt: -1 })
      .skip((page - 1) * limit)
      .limit(limit)
      .toArray();

    return successResponse({
      posts: postsList,
      pagination: {
        page,
        limit,
        total,
        pages: Math.ceil(total / limit)
      }
    });
  } catch (error) {
    console.error('Get posts error:', error);
    return errorResponse('Failed to get posts', 500);
  }
}

async function handleGetPost(req, postId) {
  try {
    const db = await getDatabase();
    const posts = db.collection('posts');

    const post = await posts.findOne({ postId });
    if (!post) {
      return errorResponse('Post not found', 404);
    }

    // Increment view count
    await posts.updateOne(
      { postId },
      { $inc: { views: 1 } }
    );

    post.views += 1;

    return successResponse({ post });
  } catch (error) {
    console.error('Get post error:', error);
    return errorResponse('Failed to get post', 500);
  }
}

async function handleUpdatePost(req, postId) {
  const user = getUserFromRequest(req);
  if (!user) {
    return errorResponse('Unauthorized', 401);
  }

  try {
    const body = await req.json();
    const { title, content, tags } = body;

    const db = await getDatabase();
    const posts = db.collection('posts');

    const post = await posts.findOne({ postId });
    if (!post) {
      return errorResponse('Post not found', 404);
    }

    if (post.authorId !== user.userId) {
      return errorResponse('Forbidden', 403);
    }

    const updateData = {
      updatedAt: new Date()
    };

    if (title) updateData.title = title;
    if (content) updateData.content = content;
    if (tags) updateData.tags = tags;

    await posts.updateOne({ postId }, { $set: updateData });

    const updatedPost = await posts.findOne({ postId });

    return successResponse({ post: updatedPost });
  } catch (error) {
    console.error('Update post error:', error);
    return errorResponse('Failed to update post', 500);
  }
}

async function handleDeletePost(req, postId) {
  const user = getUserFromRequest(req);
  if (!user) {
    return errorResponse('Unauthorized', 401);
  }

  try {
    const db = await getDatabase();
    const posts = db.collection('posts');

    const post = await posts.findOne({ postId });
    if (!post) {
      return errorResponse('Post not found', 404);
    }

    if (post.authorId !== user.userId) {
      return errorResponse('Forbidden', 403);
    }

    await posts.deleteOne({ postId });

    // Also delete associated comments
    const comments = db.collection('comments');
    await comments.deleteMany({ postId });

    return successResponse({ message: 'Post deleted successfully' });
  } catch (error) {
    console.error('Delete post error:', error);
    return errorResponse('Failed to delete post', 500);
  }
}

// Like/Unlike Post
async function handleToggleLike(req, postId) {
  const user = getUserFromRequest(req);
  if (!user) {
    return errorResponse('Unauthorized', 401);
  }

  try {
    const db = await getDatabase();
    const posts = db.collection('posts');

    const post = await posts.findOne({ postId });
    if (!post) {
      return errorResponse('Post not found', 404);
    }

    const likedBy = post.likedBy || [];
    const hasLiked = likedBy.includes(user.userId);

    if (hasLiked) {
      // Unlike
      await posts.updateOne(
        { postId },
        { 
          $pull: { likedBy: user.userId },
          $inc: { likes: -1 }
        }
      );
    } else {
      // Like
      await posts.updateOne(
        { postId },
        { 
          $push: { likedBy: user.userId },
          $inc: { likes: 1 }
        }
      );
    }

    const updatedPost = await posts.findOne({ postId });

    return successResponse({ 
      liked: !hasLiked,
      likes: updatedPost.likes 
    });
  } catch (error) {
    console.error('Toggle like error:', error);
    return errorResponse('Failed to toggle like', 500);
  }
}

// Comment Routes
async function handleCreateComment(req, postId) {
  const user = getUserFromRequest(req);
  if (!user) {
    return errorResponse('Unauthorized', 401);
  }

  try {
    const body = await req.json();
    const { content } = body;

    if (!content) {
      return errorResponse('Content is required');
    }

    const db = await getDatabase();
    const posts = db.collection('posts');
    const comments = db.collection('comments');

    const post = await posts.findOne({ postId });
    if (!post) {
      return errorResponse('Post not found', 404);
    }

    const commentId = uuidv4();
    const comment = {
      commentId,
      postId,
      content,
      authorId: user.userId,
      authorUsername: user.username,
      createdAt: new Date()
    };

    await comments.insertOne(comment);

    // Increment comment count
    await posts.updateOne(
      { postId },
      { $inc: { commentsCount: 1 } }
    );

    return successResponse({ comment }, 201);
  } catch (error) {
    console.error('Create comment error:', error);
    return errorResponse('Failed to create comment', 500);
  }
}

async function handleGetComments(req, postId) {
  try {
    const db = await getDatabase();
    const comments = db.collection('comments');

    const commentsList = await comments
      .find({ postId })
      .sort({ createdAt: -1 })
      .toArray();

    return successResponse({ comments: commentsList });
  } catch (error) {
    console.error('Get comments error:', error);
    return errorResponse('Failed to get comments', 500);
  }
}

// Analytics Route
async function handleGetAnalytics(req) {
  const user = getUserFromRequest(req);
  if (!user) {
    return errorResponse('Unauthorized', 401);
  }

  try {
    const db = await getDatabase();
    const posts = db.collection('posts');

    // Top posts by views
    const topByViews = await posts
      .find({ authorId: user.userId })
      .sort({ views: -1 })
      .limit(10)
      .toArray();

    // Top posts by likes
    const topByLikes = await posts
      .find({ authorId: user.userId })
      .sort({ likes: -1 })
      .limit(10)
      .toArray();

    // Aggregation for stats
    const stats = await posts.aggregate([
      { $match: { authorId: user.userId } },
      {
        $group: {
          _id: null,
          totalPosts: { $sum: 1 },
          totalViews: { $sum: '$views' },
          totalLikes: { $sum: '$likes' },
          totalComments: { $sum: '$commentsCount' }
        }
      }
    ]).toArray();

    const analytics = stats[0] || {
      totalPosts: 0,
      totalViews: 0,
      totalLikes: 0,
      totalComments: 0
    };

    return successResponse({
      analytics,
      topByViews,
      topByLikes
    });
  } catch (error) {
    console.error('Get analytics error:', error);
    return errorResponse('Failed to get analytics', 500);
  }
}

// Cloudinary Upload Routes
async function handleImageUpload(req) {
  if (!isCloudinaryConfigured) {
    return errorResponse('Cloudinary not configured. Please add credentials to .env', 503);
  }

  try {
    const formData = await req.formData();
    const file = formData.get('image');
    
    if (!file) {
      return NextResponse.json(
        { success: 0, error: 'No file provided' },
        { status: 400 }
      );
    }

    const arrayBuffer = await file.arrayBuffer();
    const buffer = Buffer.from(arrayBuffer);

    return new Promise((resolve) => {
      const uploadStream = cloudinary.uploader.upload_stream(
        {
          resource_type: 'auto',
          folder: 'cms-uploads',
        },
        (error, result) => {
          if (error) {
            console.error('Cloudinary upload error:', error);
            resolve(
              NextResponse.json(
                { success: 0, error: 'Upload failed' },
                { status: 500 }
              )
            );
            return;
          }

          resolve(
            NextResponse.json({
              success: 1,
              file: {
                url: result.secure_url,
                width: result.width,
                height: result.height,
              },
            })
          );
        }
      );

      uploadStream.write(buffer);
      uploadStream.end();
    });
  } catch (error) {
    console.error('Upload handler error:', error);
    return NextResponse.json(
      { success: 0, error: 'Server error' },
      { status: 500 }
    );
  }
}

// Main route handler
export async function GET(request, { params }) {
  const path = params.path ? params.path.join('/') : '';

  // Route matching
  if (path === 'auth/profile') {
    return handleGetProfile(request);
  }
  
  if (path === 'posts') {
    return handleGetPosts(request);
  }
  
  if (path.startsWith('posts/') && !path.includes('/comments') && !path.includes('/like')) {
    const postId = path.split('/')[1];
    return handleGetPost(request, postId);
  }
  
  if (path.match(/^posts\/[^\/]+\/comments$/)) {
    const postId = path.split('/')[1];
    return handleGetComments(request, postId);
  }
  
  if (path === 'analytics') {
    return handleGetAnalytics(request);
  }

  return errorResponse('Not found', 404);
}

export async function POST(request, { params }) {
  const path = params.path ? params.path.join('/') : '';

  // Route matching
  if (path === 'auth/register') {
    return handleRegister(request);
  }
  
  if (path === 'auth/login') {
    return handleLogin(request);
  }
  
  if (path === 'posts') {
    return handleCreatePost(request);
  }
  
  if (path.match(/^posts\/[^\/]+\/comments$/)) {
    const postId = path.split('/')[1];
    return handleCreateComment(request, postId);
  }
  
  if (path.match(/^posts\/[^\/]+\/like$/)) {
    const postId = path.split('/')[1];
    return handleToggleLike(request, postId);
  }
  
  if (path === 'upload/image') {
    return handleImageUpload(request);
  }

  return errorResponse('Not found', 404);
}

export async function PUT(request, { params }) {
  const path = params.path ? params.path.join('/') : '';

  if (path.startsWith('posts/') && path.split('/').length === 2) {
    const postId = path.split('/')[1];
    return handleUpdatePost(request, postId);
  }

  return errorResponse('Not found', 404);
}

export async function DELETE(request, { params }) {
  const path = params.path ? params.path.join('/') : '';

  if (path.startsWith('posts/')) {
    const postId = path.split('/')[1];
    return handleDeletePost(request, postId);
  }

  return errorResponse('Not found', 404);
}
