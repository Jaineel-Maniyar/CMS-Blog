# BlogCMS - Multi-format Content Management System

A powerful, modern Content Management System built with Next.js, MongoDB, and Editor.js for creating rich, multi-format blog posts.

## Features

### Core Features
✅ **JWT Authentication** - Secure user registration and login  
✅ **Editor.js Integration** - Rich content editor with multiple block types:
  - Headers (H1-H4)
  - Paragraphs with inline formatting
  - Ordered & Unordered Lists
  - Code Blocks
  - Quotes
  - Checklists
  - Image Uploads (with Cloudinary)
  
✅ **Post Management** - Full CRUD operations for blog posts  
✅ **Engagement Features**:
  - Like/Unlike posts
  - View counter
  - Comments system
  
✅ **Analytics Dashboard** - Track your blog performance with MongoDB aggregation:
  - Total posts, views, likes, and comments
  - Top posts by views
  - Top posts by likes

### Technical Highlights
- **Next.js 14** - Modern React framework with App Router
- **MongoDB** - Flexible NoSQL database for storing content blocks
- **Cloudinary** - Cloud-based image and video management
- **Shadcn/UI** - Beautiful, accessible components
- **Tailwind CSS** - Utility-first styling
- **JWT** - Secure authentication

## Getting Started

### Prerequisites
- Node.js 18+ installed
- MongoDB running locally or remote instance
- (Optional) Cloudinary account for image uploads

### Installation

1. **Install Dependencies**
```bash
yarn install
```

2. **Environment Setup**
The `.env` file is already configured with:
- MongoDB connection (local)
- Database name: `cms_db`
- JWT secret for authentication

**Optional: Add Cloudinary credentials for image uploads**
```env
NEXT_PUBLIC_CLOUDINARY_CLOUD_NAME=your_cloud_name
NEXT_PUBLIC_CLOUDINARY_API_KEY=your_api_key
CLOUDINARY_API_SECRET=your_api_secret
```

Get your Cloudinary credentials from: https://cloudinary.com/console

3. **Run the Application**
```bash
yarn dev
```

The app will be available at http://localhost:3000

## Usage Guide

### 1. Create an Account
- Click "Register" in the header
- Fill in your username, email, and password
- You'll be automatically logged in

### 2. Create Your First Post
- Click "New Post" button
- Enter a title
- Add tags (press Enter after each tag)
- Use the rich editor to create content:
  - Click the "+" icon to add different block types
  - Drag and drop to reorder blocks
  - Use inline toolbar for text formatting

### 3. Supported Content Blocks
- **Header** - Add section headings
- **Paragraph** - Regular text with formatting
- **List** - Bullet or numbered lists
- **Code** - Syntax-highlighted code blocks
- **Quote** - Blockquotes with attribution
- **Checklist** - Interactive to-do lists
- **Image** - Upload images (requires Cloudinary)

### 4. Engage with Posts
- **View** - Click "Read More" on any post
- **Like** - Click the heart icon (requires login)
- **Comment** - Add comments on posts (requires login)

### 5. Analytics
- Click the "Analytics" tab when logged in
- View your post performance
- See top-performing posts by views and likes

## API Endpoints

### Authentication
- `POST /api/auth/register` - Create new account
- `POST /api/auth/login` - Login
- `GET /api/auth/profile` - Get user profile (requires auth)

### Posts
- `GET /api/posts` - List all posts (supports pagination)
- `POST /api/posts` - Create new post (requires auth)
- `GET /api/posts/:id` - Get single post
- `PUT /api/posts/:id` - Update post (requires auth)
- `DELETE /api/posts/:id` - Delete post (requires auth)
- `POST /api/posts/:id/like` - Toggle like on post (requires auth)

### Comments
- `GET /api/posts/:id/comments` - Get post comments
- `POST /api/posts/:id/comments` - Add comment (requires auth)

### Analytics
- `GET /api/analytics` - Get user analytics (requires auth)

### Uploads
- `POST /api/upload/image` - Upload image to Cloudinary (requires auth & Cloudinary config)

## Database Schema

### Users Collection
```javascript
{
  userId: String (UUID),
  username: String,
  email: String,
  fullName: String,
  password: String (hashed),
  createdAt: Date,
  role: String
}
```

### Posts Collection
```javascript
{
  postId: String (UUID),
  title: String,
  content: Object (Editor.js data),
  tags: Array<String>,
  authorId: String,
  authorUsername: String,
  createdAt: Date,
  updatedAt: Date,
  published: Boolean,
  views: Number,
  likes: Number,
  likedBy: Array<String>,
  commentsCount: Number
}
```

### Comments Collection
```javascript
{
  commentId: String (UUID),
  postId: String,
  content: String,
  authorId: String,
  authorUsername: String,
  createdAt: Date
}
```

## Tech Stack

### Frontend
- **Next.js 14** - React framework
- **React 18** - UI library
- **Tailwind CSS** - Styling
- **Shadcn/UI** - Component library
- **Editor.js** - Rich content editor
- **Lucide React** - Icons

### Backend
- **Next.js API Routes** - Serverless API
- **MongoDB** - Database
- **Mongoose** - ODM (via native driver)
- **JWT** - Authentication
- **bcryptjs** - Password hashing

### External Services
- **Cloudinary** - Image/Video hosting (optional)

## Project Structure

```
/app
├── app/
│   ├── api/
│   │   └── [[...path]]/
│   │       └── route.js          # API routes handler
│   ├── layout.js                  # Root layout
│   ├── page.js                    # Main application
│   └── globals.css                # Global styles
├── components/
│   ├── ui/                        # Shadcn components
│   ├── EditorComponent.js         # Editor.js wrapper
│   └── theme-provider.jsx         # Theme provider
├── lib/
│   ├── mongodb.js                 # MongoDB connection
│   ├── auth.js                    # Authentication utilities
│   └── cloudinary.js              # Cloudinary config
├── hooks/
│   └── use-toast.js               # Toast notifications
└── .env                           # Environment variables
```

## Features Breakdown

### 1. Rich Content Editor
The core of BlogCMS is the Editor.js integration which allows:
- Block-based editing
- Inline text formatting
- Multiple content types in a single post
- Drag-and-drop block reordering
- Clean JSON output for storage

### 2. MongoDB Content Storage
Posts are stored as single documents with:
- Flexible schema for content blocks
- Efficient queries with indexing
- Aggregation for analytics
- Atomic operations for likes/views

### 3. Authentication System
- JWT-based authentication
- Bcrypt password hashing
- Token stored in localStorage
- Protected routes and endpoints

### 4. Engagement System
- Real-time like counts
- View tracking
- Threaded comments
- User-specific interactions

### 5. Analytics Dashboard
MongoDB aggregation pipeline provides:
- Total statistics across all posts
- Top performers ranking
- Author-specific metrics
- Performance insights

## Cloudinary Integration

### Without Cloudinary
- Editor.js image block will show error message
- You can still use image URLs manually
- All other features work perfectly

### With Cloudinary
1. Sign up at https://cloudinary.com
2. Get your credentials from the dashboard
3. Add to `.env` file
4. Restart the application
5. Image uploads will work seamlessly in the editor

## Development

### Adding New Block Types
To add more Editor.js block types:

1. Install the block package:
```bash
yarn add @editorjs/your-block
```

2. Import in EditorComponent.js:
```javascript
const YourBlock = (await import('@editorjs/your-block')).default;
```

3. Add to tools configuration:
```javascript
yourBlock: {
  class: YourBlock,
  config: {
    // configuration
  }
}
```

4. Add rendering logic in page.js `renderContent` function

### Customizing Styles
- Edit `/app/globals.css` for global styles
- Modify Tailwind classes in components
- Update theme colors in `tailwind.config.js`

## Troubleshooting

### MongoDB Connection Issues
- Ensure MongoDB is running: `sudo systemctl status mongodb`
- Check connection string in `.env`
- Verify port 27017 is not blocked

### Image Upload Not Working
- Check Cloudinary credentials
- Verify environment variables are set
- Restart the application after adding credentials
- Check browser console for errors

### Authentication Issues
- Clear localStorage: `localStorage.clear()`
- Check JWT_SECRET in `.env`
- Verify token is being sent in Authorization header

## Production Deployment

### Environment Variables
Set these in your production environment:
- `MONGO_URL` - Production MongoDB connection
- `DB_NAME` - Production database name
- `JWT_SECRET` - Strong secret key (change the default!)
- `NEXT_PUBLIC_BASE_URL` - Your production URL
- Cloudinary credentials (if using)

### Build
```bash
yarn build
yarn start
```

### Security Checklist
- [ ] Change JWT_SECRET from default
- [ ] Use strong MongoDB password
- [ ] Enable CORS restrictions
- [ ] Add rate limiting
- [ ] Implement input validation
- [ ] Use HTTPS
- [ ] Secure Cloudinary credentials

## Future Enhancements

Potential features to add:
- [ ] Draft posts
- [ ] Post scheduling
- [ ] Categories/Topics
- [ ] Search functionality
- [ ] User profiles
- [ ] Social sharing
- [ ] Email notifications
- [ ] Rich text in comments
- [ ] Post revisions/history
- [ ] Media gallery
- [ ] SEO optimization
- [ ] Multi-author support

## License

MIT License - feel free to use this project for personal or commercial purposes.

## Support

For issues or questions:
1. Check this README
2. Review the code comments
3. Check MongoDB and Next.js documentation

## Credits

Built with:
- Next.js by Vercel
- Editor.js by CodeX Team
- Shadcn/UI by Shadcn
- MongoDB by MongoDB Inc.
- Cloudinary by Cloudinary Ltd.

---

**Happy Blogging! ✍️**
