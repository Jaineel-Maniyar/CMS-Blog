#!/usr/bin/env python3
"""
Focused test for the specific issues found in the backend testing
"""

import requests
import json
import uuid

BASE_URL = "https://nextblogcms.preview.emergentagent.com/api"
HEADERS = {"Content-Type": "application/json"}

def test_put_route_fix():
    """Test that the PUT route fix is working"""
    print("=== Testing PUT Route Fix ===")
    
    # First register and login to get a valid token
    test_id = str(uuid.uuid4())[:8]
    register_data = {
        "username": f"testuser_{test_id}",
        "email": f"test_{test_id}@example.com",
        "password": "TestPass123!",
        "fullName": f"Test User {test_id}"
    }
    
    # Register
    reg_response = requests.post(f"{BASE_URL}/auth/register", json=register_data, headers=HEADERS, timeout=10)
    if reg_response.status_code != 200:
        print(f"❌ Registration failed: {reg_response.text}")
        return False
    
    token = reg_response.json()["token"]
    auth_headers = HEADERS.copy()
    auth_headers["Authorization"] = f"Bearer {token}"
    
    # Create a post
    post_data = {
        "title": "Test Post for Update",
        "content": {"blocks": [{"type": "paragraph", "data": {"text": "Original content"}}]},
        "tags": ["test"]
    }
    
    post_response = requests.post(f"{BASE_URL}/posts", json=post_data, headers=auth_headers, timeout=10)
    if post_response.status_code != 201:
        print(f"❌ Post creation failed: {post_response.text}")
        return False
    
    post_id = post_response.json()["post"]["postId"]
    print(f"✅ Created post with ID: {post_id}")
    
    # Now test the PUT route
    update_data = {
        "title": "Updated Test Post",
        "content": {"blocks": [{"type": "paragraph", "data": {"text": "Updated content"}}]}
    }
    
    put_response = requests.put(f"{BASE_URL}/posts/{post_id}", json=update_data, headers=auth_headers, timeout=10)
    
    if put_response.status_code == 200:
        updated_post = put_response.json()["post"]
        if updated_post["title"] == "Updated Test Post":
            print("✅ PUT route is working correctly!")
            return True
        else:
            print(f"❌ Update didn't work: {updated_post['title']}")
            return False
    else:
        print(f"❌ PUT request failed: {put_response.status_code} - {put_response.text}")
        return False

def test_like_toggle():
    """Test the like/unlike toggle functionality"""
    print("\n=== Testing Like Toggle ===")
    
    # Register and create post (reuse logic from above)
    test_id = str(uuid.uuid4())[:8]
    register_data = {
        "username": f"likeuser_{test_id}",
        "email": f"like_{test_id}@example.com",
        "password": "LikePass123!",
        "fullName": f"Like User {test_id}"
    }
    
    reg_response = requests.post(f"{BASE_URL}/auth/register", json=register_data, headers=HEADERS, timeout=10)
    if reg_response.status_code != 200:
        print(f"❌ Registration failed: {reg_response.text}")
        return False
    
    token = reg_response.json()["token"]
    auth_headers = HEADERS.copy()
    auth_headers["Authorization"] = f"Bearer {token}"
    
    post_data = {
        "title": "Test Post for Likes",
        "content": {"blocks": [{"type": "paragraph", "data": {"text": "Like this post"}}]},
        "tags": ["test"]
    }
    
    post_response = requests.post(f"{BASE_URL}/posts", json=post_data, headers=auth_headers, timeout=10)
    if post_response.status_code != 201:
        print(f"❌ Post creation failed: {post_response.text}")
        return False
    
    post_id = post_response.json()["post"]["postId"]
    
    # First like
    like1_response = requests.post(f"{BASE_URL}/posts/{post_id}/like", headers=auth_headers, timeout=10)
    if like1_response.status_code != 200:
        print(f"❌ First like failed: {like1_response.text}")
        return False
    
    like1_data = like1_response.json()
    print(f"First like - Liked: {like1_data['liked']}, Likes: {like1_data['likes']}")
    
    # Second like (should unlike)
    like2_response = requests.post(f"{BASE_URL}/posts/{post_id}/like", headers=auth_headers, timeout=10)
    if like2_response.status_code != 200:
        print(f"❌ Second like failed: {like2_response.text}")
        return False
    
    like2_data = like2_response.json()
    print(f"Second like - Liked: {like2_data['liked']}, Likes: {like2_data['likes']}")
    
    # Check if toggle worked correctly
    if like1_data['liked'] == True and like2_data['liked'] == False:
        if like1_data['likes'] == 1 and like2_data['likes'] == 0:
            print("✅ Like toggle is working correctly!")
            return True
        else:
            print(f"❌ Like counts incorrect: {like1_data['likes']} -> {like2_data['likes']}")
            return False
    else:
        print(f"❌ Like toggle not working: {like1_data['liked']} -> {like2_data['liked']}")
        return False

def test_unauthorized_endpoints():
    """Test unauthorized access with proper timeout handling"""
    print("\n=== Testing Unauthorized Access ===")
    
    # Test without any token
    try:
        response = requests.post(f"{BASE_URL}/posts", 
                               json={"title": "Unauthorized", "content": {"blocks": []}}, 
                               headers=HEADERS, 
                               timeout=5)
        
        if response.status_code == 401:
            print("✅ Unauthorized access correctly rejected")
            return True
        else:
            print(f"❌ Expected 401, got {response.status_code}")
            return False
    except requests.exceptions.Timeout:
        print("❌ Request timed out")
        return False
    except Exception as e:
        print(f"❌ Request failed: {e}")
        return False

if __name__ == "__main__":
    print("🔧 Running Focused Backend Tests")
    print("=" * 50)
    
    results = []
    results.append(test_put_route_fix())
    results.append(test_like_toggle())
    results.append(test_unauthorized_endpoints())
    
    print("\n" + "=" * 50)
    passed = sum(results)
    total = len(results)
    print(f"📊 Results: {passed}/{total} tests passed")
    
    if passed == total:
        print("🎉 All focused tests passed!")
    else:
        print("⚠️ Some issues remain")