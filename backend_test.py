#!/usr/bin/env python3
"""
Comprehensive Backend API Testing for Multi-format Blog CMS
Tests all backend functionality including auth, posts, comments, likes, and analytics
"""

import requests
import json
import uuid
import time
from datetime import datetime

# Configuration
BASE_URL = "https://nextblogcms.preview.emergentagent.com/api"
HEADERS = {"Content-Type": "application/json"}

class CMSBackendTester:
    def __init__(self):
        self.base_url = BASE_URL
        self.headers = HEADERS.copy()
        self.auth_token = None
        self.test_user_id = None
        self.test_post_id = None
        self.test_comment_id = None
        self.results = {
            "auth": {"passed": 0, "failed": 0, "details": []},
            "posts": {"passed": 0, "failed": 0, "details": []},
            "engagement": {"passed": 0, "failed": 0, "details": []},
            "comments": {"passed": 0, "failed": 0, "details": []},
            "analytics": {"passed": 0, "failed": 0, "details": []}
        }

    def log_result(self, category, test_name, success, message, response_data=None):
        """Log test result"""
        if success:
            self.results[category]["passed"] += 1
            status = "✅ PASS"
        else:
            self.results[category]["failed"] += 1
            status = "❌ FAIL"
        
        detail = {
            "test": test_name,
            "status": status,
            "message": message,
            "timestamp": datetime.now().isoformat()
        }
        if response_data:
            detail["response"] = response_data
            
        self.results[category]["details"].append(detail)
        print(f"{status}: {test_name} - {message}")

    def make_request(self, method, endpoint, data=None, auth_required=True):
        """Make HTTP request with proper headers"""
        url = f"{self.base_url}/{endpoint}"
        headers = self.headers.copy()
        
        if auth_required and self.auth_token:
            headers["Authorization"] = f"Bearer {self.auth_token}"
        
        try:
            if method == "GET":
                response = requests.get(url, headers=headers, timeout=30)
            elif method == "POST":
                response = requests.post(url, headers=headers, json=data, timeout=30)
            elif method == "PUT":
                response = requests.put(url, headers=headers, json=data, timeout=30)
            elif method == "DELETE":
                response = requests.delete(url, headers=headers, timeout=30)
            else:
                raise ValueError(f"Unsupported method: {method}")
            
            return response
        except requests.exceptions.RequestException as e:
            print(f"Request failed: {e}")
            return None

    def test_user_registration(self):
        """Test user registration"""
        print("\n=== Testing User Registration ===")
        
        # Generate unique test data
        test_id = str(uuid.uuid4())[:8]
        test_data = {
            "username": f"testuser_{test_id}",
            "email": f"test_{test_id}@example.com",
            "password": "SecurePass123!",
            "fullName": f"Test User {test_id}"
        }
        
        response = self.make_request("POST", "auth/register", test_data, auth_required=False)
        
        if response and response.status_code == 200:
            data = response.json()
            if "token" in data and "user" in data:
                self.auth_token = data["token"]
                self.test_user_id = data["user"]["userId"]
                self.log_result("auth", "User Registration", True, 
                              f"User registered successfully with ID: {self.test_user_id}")
                return True
            else:
                self.log_result("auth", "User Registration", False, 
                              "Missing token or user in response", data)
        else:
            error_msg = response.json().get("error", "Unknown error") if response else "No response"
            self.log_result("auth", "User Registration", False, 
                          f"Registration failed: {error_msg}")
        return False

    def test_user_login(self):
        """Test user login with existing credentials"""
        print("\n=== Testing User Login ===")
        
        # First register a user for login test
        test_id = str(uuid.uuid4())[:8]
        register_data = {
            "username": f"loginuser_{test_id}",
            "email": f"login_{test_id}@example.com",
            "password": "LoginPass123!",
            "fullName": f"Login User {test_id}"
        }
        
        # Register user
        reg_response = self.make_request("POST", "auth/register", register_data, auth_required=False)
        if not reg_response or reg_response.status_code != 200:
            self.log_result("auth", "User Login Setup", False, "Failed to create user for login test")
            return False
        
        # Test login
        login_data = {
            "email": register_data["email"],
            "password": register_data["password"]
        }
        
        response = self.make_request("POST", "auth/login", login_data, auth_required=False)
        
        if response and response.status_code == 200:
            data = response.json()
            if "token" in data and "user" in data:
                # Update auth token for subsequent tests
                self.auth_token = data["token"]
                self.log_result("auth", "User Login", True, 
                              f"Login successful for user: {data['user']['username']}")
                return True
            else:
                self.log_result("auth", "User Login", False, 
                              "Missing token or user in response", data)
        else:
            error_msg = response.json().get("error", "Unknown error") if response else "No response"
            self.log_result("auth", "User Login", False, f"Login failed: {error_msg}")
        return False

    def test_invalid_login(self):
        """Test login with invalid credentials"""
        print("\n=== Testing Invalid Login ===")
        
        invalid_data = {
            "email": "nonexistent@example.com",
            "password": "wrongpassword"
        }
        
        response = self.make_request("POST", "auth/login", invalid_data, auth_required=False)
        
        if response and response.status_code == 401:
            self.log_result("auth", "Invalid Login", True, 
                          "Correctly rejected invalid credentials")
            return True
        else:
            self.log_result("auth", "Invalid Login", False, 
                          f"Expected 401, got {response.status_code if response else 'No response'}")
        return False

    def test_get_profile(self):
        """Test getting user profile"""
        print("\n=== Testing Get Profile ===")
        
        if not self.auth_token:
            self.log_result("auth", "Get Profile", False, "No auth token available")
            return False
        
        response = self.make_request("GET", "auth/profile")
        
        if response and response.status_code == 200:
            data = response.json()
            if "userId" in data and "username" in data:
                self.log_result("auth", "Get Profile", True, 
                              f"Profile retrieved for user: {data['username']}")
                return True
            else:
                self.log_result("auth", "Get Profile", False, 
                              "Missing user data in response", data)
        else:
            error_msg = response.json().get("error", "Unknown error") if response else "No response"
            self.log_result("auth", "Get Profile", False, f"Profile fetch failed: {error_msg}")
        return False

    def test_create_post(self):
        """Test creating a new post"""
        print("\n=== Testing Create Post ===")
        
        if not self.auth_token:
            self.log_result("posts", "Create Post", False, "No auth token available")
            return False
        
        # Create realistic Editor.js content
        post_data = {
            "title": "Test Blog Post - Advanced CMS Features",
            "content": {
                "time": int(time.time() * 1000),
                "blocks": [
                    {
                        "id": "header_block",
                        "type": "header",
                        "data": {
                            "text": "Welcome to Our Advanced CMS",
                            "level": 2
                        }
                    },
                    {
                        "id": "paragraph_block",
                        "type": "paragraph",
                        "data": {
                            "text": "This is a comprehensive test of our multi-format blog CMS system. It supports rich content creation with Editor.js integration."
                        }
                    },
                    {
                        "id": "list_block",
                        "type": "list",
                        "data": {
                            "style": "unordered",
                            "items": [
                                "Rich text editing",
                                "Image uploads",
                                "Code blocks",
                                "Lists and headers"
                            ]
                        }
                    }
                ],
                "version": "2.30.7"
            },
            "tags": ["test", "cms", "blog", "editorjs"]
        }
        
        response = self.make_request("POST", "posts", post_data)
        
        if response and response.status_code == 201:
            data = response.json()
            if "post" in data and "postId" in data["post"]:
                self.test_post_id = data["post"]["postId"]
                self.log_result("posts", "Create Post", True, 
                              f"Post created successfully with ID: {self.test_post_id}")
                return True
            else:
                self.log_result("posts", "Create Post", False, 
                              "Missing post data in response", data)
        else:
            error_msg = response.json().get("error", "Unknown error") if response else "No response"
            self.log_result("posts", "Create Post", False, f"Post creation failed: {error_msg}")
        return False

    def test_get_posts(self):
        """Test getting all posts"""
        print("\n=== Testing Get Posts ===")
        
        response = self.make_request("GET", "posts", auth_required=False)
        
        if response and response.status_code == 200:
            data = response.json()
            if "posts" in data and "pagination" in data:
                posts_count = len(data["posts"])
                self.log_result("posts", "Get Posts", True, 
                              f"Retrieved {posts_count} posts with pagination")
                return True
            else:
                self.log_result("posts", "Get Posts", False, 
                              "Missing posts or pagination in response", data)
        else:
            error_msg = response.json().get("error", "Unknown error") if response else "No response"
            self.log_result("posts", "Get Posts", False, f"Get posts failed: {error_msg}")
        return False

    def test_get_single_post(self):
        """Test getting a single post by ID"""
        print("\n=== Testing Get Single Post ===")
        
        if not self.test_post_id:
            self.log_result("posts", "Get Single Post", False, "No test post ID available")
            return False
        
        response = self.make_request("GET", f"posts/{self.test_post_id}", auth_required=False)
        
        if response and response.status_code == 200:
            data = response.json()
            if "post" in data and data["post"]["postId"] == self.test_post_id:
                # Check if view count incremented
                views = data["post"].get("views", 0)
                self.log_result("posts", "Get Single Post", True, 
                              f"Post retrieved successfully, views: {views}")
                return True
            else:
                self.log_result("posts", "Get Single Post", False, 
                              "Post data mismatch", data)
        else:
            error_msg = response.json().get("error", "Unknown error") if response else "No response"
            self.log_result("posts", "Get Single Post", False, f"Get single post failed: {error_msg}")
        return False

    def test_update_post(self):
        """Test updating a post"""
        print("\n=== Testing Update Post ===")
        
        if not self.test_post_id or not self.auth_token:
            self.log_result("posts", "Update Post", False, "Missing post ID or auth token")
            return False
        
        update_data = {
            "title": "Updated Test Blog Post - Advanced CMS Features",
            "content": {
                "time": int(time.time() * 1000),
                "blocks": [
                    {
                        "id": "updated_header",
                        "type": "header",
                        "data": {
                            "text": "Updated: Welcome to Our Advanced CMS",
                            "level": 1
                        }
                    },
                    {
                        "id": "updated_paragraph",
                        "type": "paragraph",
                        "data": {
                            "text": "This post has been updated to test the PUT functionality of our CMS API."
                        }
                    }
                ],
                "version": "2.30.7"
            },
            "tags": ["updated", "test", "cms"]
        }
        
        response = self.make_request("PUT", f"posts/{self.test_post_id}", update_data)
        
        if response and response.status_code == 200:
            data = response.json()
            if "post" in data and data["post"]["title"].startswith("Updated"):
                self.log_result("posts", "Update Post", True, 
                              "Post updated successfully")
                return True
            else:
                self.log_result("posts", "Update Post", False, 
                              "Post update not reflected", data)
        else:
            error_msg = response.json().get("error", "Unknown error") if response else "No response"
            self.log_result("posts", "Update Post", False, f"Post update failed: {error_msg}")
        return False

    def test_like_post(self):
        """Test liking a post"""
        print("\n=== Testing Like Post ===")
        
        if not self.test_post_id or not self.auth_token:
            self.log_result("engagement", "Like Post", False, "Missing post ID or auth token")
            return False
        
        response = self.make_request("POST", f"posts/{self.test_post_id}/like")
        
        if response and response.status_code == 200:
            data = response.json()
            if "liked" in data and "likes" in data:
                liked_status = data["liked"]
                likes_count = data["likes"]
                self.log_result("engagement", "Like Post", True, 
                              f"Post {'liked' if liked_status else 'unliked'}, total likes: {likes_count}")
                return True
            else:
                self.log_result("engagement", "Like Post", False, 
                              "Missing like data in response", data)
        else:
            error_msg = response.json().get("error", "Unknown error") if response else "No response"
            self.log_result("engagement", "Like Post", False, f"Like post failed: {error_msg}")
        return False

    def test_unlike_post(self):
        """Test unliking a post (toggle functionality)"""
        print("\n=== Testing Unlike Post ===")
        
        if not self.test_post_id or not self.auth_token:
            self.log_result("engagement", "Unlike Post", False, "Missing post ID or auth token")
            return False
        
        # Like the post first, then unlike it
        like_response = self.make_request("POST", f"posts/{self.test_post_id}/like")
        if not like_response or like_response.status_code != 200:
            self.log_result("engagement", "Unlike Post Setup", False, "Failed to like post first")
            return False
        
        # Now unlike it
        unlike_response = self.make_request("POST", f"posts/{self.test_post_id}/like")
        
        if unlike_response and unlike_response.status_code == 200:
            data = unlike_response.json()
            if "liked" in data and not data["liked"]:
                likes_count = data["likes"]
                self.log_result("engagement", "Unlike Post", True, 
                              f"Post unliked successfully, total likes: {likes_count}")
                return True
            else:
                self.log_result("engagement", "Unlike Post", False, 
                              "Post still shows as liked", data)
        else:
            error_msg = unlike_response.json().get("error", "Unknown error") if unlike_response else "No response"
            self.log_result("engagement", "Unlike Post", False, f"Unlike post failed: {error_msg}")
        return False

    def test_create_comment(self):
        """Test creating a comment on a post"""
        print("\n=== Testing Create Comment ===")
        
        if not self.test_post_id or not self.auth_token:
            self.log_result("comments", "Create Comment", False, "Missing post ID or auth token")
            return False
        
        comment_data = {
            "content": "This is a test comment on the blog post. Great article about CMS features!"
        }
        
        response = self.make_request("POST", f"posts/{self.test_post_id}/comments", comment_data)
        
        if response and response.status_code == 201:
            data = response.json()
            if "comment" in data and "commentId" in data["comment"]:
                self.test_comment_id = data["comment"]["commentId"]
                self.log_result("comments", "Create Comment", True, 
                              f"Comment created successfully with ID: {self.test_comment_id}")
                return True
            else:
                self.log_result("comments", "Create Comment", False, 
                              "Missing comment data in response", data)
        else:
            error_msg = response.json().get("error", "Unknown error") if response else "No response"
            self.log_result("comments", "Create Comment", False, f"Comment creation failed: {error_msg}")
        return False

    def test_get_comments(self):
        """Test getting comments for a post"""
        print("\n=== Testing Get Comments ===")
        
        if not self.test_post_id:
            self.log_result("comments", "Get Comments", False, "No test post ID available")
            return False
        
        response = self.make_request("GET", f"posts/{self.test_post_id}/comments", auth_required=False)
        
        if response and response.status_code == 200:
            data = response.json()
            if "comments" in data:
                comments_count = len(data["comments"])
                self.log_result("comments", "Get Comments", True, 
                              f"Retrieved {comments_count} comments for post")
                return True
            else:
                self.log_result("comments", "Get Comments", False, 
                              "Missing comments in response", data)
        else:
            error_msg = response.json().get("error", "Unknown error") if response else "No response"
            self.log_result("comments", "Get Comments", False, f"Get comments failed: {error_msg}")
        return False

    def test_analytics(self):
        """Test getting user analytics"""
        print("\n=== Testing Analytics ===")
        
        if not self.auth_token:
            self.log_result("analytics", "Get Analytics", False, "No auth token available")
            return False
        
        response = self.make_request("GET", "analytics")
        
        if response and response.status_code == 200:
            data = response.json()
            if "analytics" in data and "topByViews" in data and "topByLikes" in data:
                analytics = data["analytics"]
                total_posts = analytics.get("totalPosts", 0)
                total_views = analytics.get("totalViews", 0)
                total_likes = analytics.get("totalLikes", 0)
                total_comments = analytics.get("totalComments", 0)
                
                self.log_result("analytics", "Get Analytics", True, 
                              f"Analytics retrieved - Posts: {total_posts}, Views: {total_views}, Likes: {total_likes}, Comments: {total_comments}")
                return True
            else:
                self.log_result("analytics", "Get Analytics", False, 
                              "Missing analytics data in response", data)
        else:
            error_msg = response.json().get("error", "Unknown error") if response else "No response"
            self.log_result("analytics", "Get Analytics", False, f"Analytics failed: {error_msg}")
        return False

    def test_delete_post(self):
        """Test deleting a post"""
        print("\n=== Testing Delete Post ===")
        
        if not self.test_post_id or not self.auth_token:
            self.log_result("posts", "Delete Post", False, "Missing post ID or auth token")
            return False
        
        response = self.make_request("DELETE", f"posts/{self.test_post_id}")
        
        if response and response.status_code == 200:
            data = response.json()
            if "message" in data:
                self.log_result("posts", "Delete Post", True, 
                              f"Post deleted successfully: {data['message']}")
                return True
            else:
                self.log_result("posts", "Delete Post", False, 
                              "Missing success message", data)
        else:
            error_msg = response.json().get("error", "Unknown error") if response else "No response"
            self.log_result("posts", "Delete Post", False, f"Delete post failed: {error_msg}")
        return False

    def test_unauthorized_access(self):
        """Test unauthorized access to protected endpoints"""
        print("\n=== Testing Unauthorized Access ===")
        
        # Temporarily remove auth token
        original_token = self.auth_token
        self.auth_token = None
        
        # Test creating post without auth
        post_data = {"title": "Unauthorized Post", "content": {"blocks": []}}
        response = self.make_request("POST", "posts", post_data)
        
        if response and response.status_code == 401:
            self.log_result("auth", "Unauthorized Access", True, 
                          "Correctly rejected unauthorized post creation")
            success = True
        else:
            self.log_result("auth", "Unauthorized Access", False, 
                          f"Expected 401, got {response.status_code if response else 'No response'}")
            success = False
        
        # Restore auth token
        self.auth_token = original_token
        return success

    def run_all_tests(self):
        """Run all backend tests"""
        print("🚀 Starting Comprehensive Backend API Testing for Multi-format Blog CMS")
        print(f"Testing against: {self.base_url}")
        print("=" * 80)
        
        # Authentication Tests
        print("\n📋 AUTHENTICATION TESTS")
        self.test_user_registration()
        self.test_user_login()
        self.test_invalid_login()
        self.test_get_profile()
        self.test_unauthorized_access()
        
        # Posts CRUD Tests
        print("\n📝 POSTS CRUD TESTS")
        self.test_create_post()
        self.test_get_posts()
        self.test_get_single_post()
        self.test_update_post()
        
        # Engagement Tests
        print("\n❤️ ENGAGEMENT TESTS")
        self.test_like_post()
        self.test_unlike_post()
        
        # Comments Tests
        print("\n💬 COMMENTS TESTS")
        self.test_create_comment()
        self.test_get_comments()
        
        # Analytics Tests
        print("\n📊 ANALYTICS TESTS")
        self.test_analytics()
        
        # Cleanup Tests
        print("\n🗑️ CLEANUP TESTS")
        self.test_delete_post()
        
        # Print Summary
        self.print_summary()

    def print_summary(self):
        """Print test results summary"""
        print("\n" + "=" * 80)
        print("📊 TEST RESULTS SUMMARY")
        print("=" * 80)
        
        total_passed = 0
        total_failed = 0
        
        for category, results in self.results.items():
            passed = results["passed"]
            failed = results["failed"]
            total = passed + failed
            
            total_passed += passed
            total_failed += failed
            
            if total > 0:
                success_rate = (passed / total) * 100
                status = "✅" if failed == 0 else "⚠️" if success_rate >= 70 else "❌"
                print(f"{status} {category.upper()}: {passed}/{total} passed ({success_rate:.1f}%)")
                
                # Show failed tests
                if failed > 0:
                    for detail in results["details"]:
                        if "❌ FAIL" in detail["status"]:
                            print(f"   - {detail['test']}: {detail['message']}")
        
        print("-" * 80)
        grand_total = total_passed + total_failed
        if grand_total > 0:
            overall_success = (total_passed / grand_total) * 100
            overall_status = "✅" if total_failed == 0 else "⚠️" if overall_success >= 70 else "❌"
            print(f"{overall_status} OVERALL: {total_passed}/{grand_total} tests passed ({overall_success:.1f}%)")
        
        print("=" * 80)
        
        # Determine overall system status
        if total_failed == 0:
            print("🎉 ALL TESTS PASSED - Backend is fully functional!")
            return True
        elif overall_success >= 70:
            print("⚠️ MOSTLY WORKING - Some minor issues detected")
            return True
        else:
            print("❌ CRITICAL ISSUES - Backend has significant problems")
            return False

if __name__ == "__main__":
    tester = CMSBackendTester()
    success = tester.run_all_tests()
    
    # Exit with appropriate code
    exit(0 if success else 1)