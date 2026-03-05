## 1. 架构设计

```mermaid
graph TD
    A[移动端App] --> B[React Native前端]
    C[Web端] --> D[React前端]
    B --> E[Supabase后端服务]
    D --> E
    E --> F[PostgreSQL数据库]
    E --> G[对象存储]
    B --> H[AI试穿服务]
    D --> H
    H --> I[图像识别API]
    H --> J[3D渲染引擎]

    subgraph "客户端层"
        A
        C
    end

    subgraph "前端框架"
        B
        D
    end

    subgraph "后端服务层"
        E
        H
    end

    subgraph "数据存储层"
        F
        G
    end

    subgraph "AI服务层"
        I
        J
    end
```

## 2. 技术栈描述

- **移动端**: React Native@0.72 + Native Modules
- **Web端**: React@18 + TypeScript@5 + Vite@4
- **初始化工具**: React Native CLI / Vite-init
- **后端**: Supabase (PostgreSQL + Auth + Storage)
- **3D引擎**: Three.js@0.158 + @react-three/fiber@8 + @react-three/drei@9
- **AI服务**: Python@3.11 + FastAPI + TensorFlow@2.14
- **图像处理**: OpenCV@4.8 + Pillow@10

## 3. 路由定义

| 路由 | 用途 |
|------|------|
| / | 欢迎引导页 |
| /create-avatar | 形象创建页面 |
| /try-on | 试穿体验页面 |
| /profile | 个人中心 |
| /gallery | 试穿历史展示 |
| /settings | 应用设置 |

## 4. API定义

### 4.1 用户认证API

```
POST /api/auth/register
```

请求参数：
| 参数名 | 类型 | 必填 | 描述 |
|--------|------|------|------|
| phone | string | true | 手机号 |
| verification_code | string | true | 短信验证码 |
| password | string | true | 密码 |

响应：
```json
{
  "user_id": "uuid",
  "token": "jwt_token",
  "expires_in": 3600
}
```

### 4.2 形象管理API

```
POST /api/avatar/create
```

请求参数：
| 参数名 | 类型 | 必填 | 描述 |
|--------|------|------|------|
| name | string | true | 形象名称 |
| base_model | string | true | 基础模型类型 |
| parameters | object | true | 形象参数配置 |

### 4.3 AI试穿API

```
POST /api/try-on/process
```

请求参数：
| 参数名 | 类型 | 必填 | 描述 |
|--------|------|------|------|
| avatar_id | string | true | 形象ID |
| item_image | file | true | 物品图片 |
| item_type | string | false | 物品类型（自动识别） |

## 5. 服务器架构图

```mermaid
graph TD
    A[API网关] --> B[认证中间件]
    B --> C[用户服务]
    B --> D[形象服务]
    B --> E[试穿服务]
    
    C --> F[用户数据库]
    D --> G[形象数据库]
    E --> H[AI处理队列]
    
    H --> I[图像识别服务]
    H --> J[3D建模服务]
    
    I --> K[模型存储]
    J --> K
    
    subgraph "服务层"
        C
        D
        E
    end
    
    subgraph "数据层"
        F
        G
        K
    end
    
    subgraph "AI处理层"
        H
        I
        J
    end
```

## 6. 数据模型

### 6.1 数据模型定义

```mermaid
erDiagram
    USER ||--o{ AVATAR : creates
    USER ||--o{ TRY_ON_HISTORY : has
    AVATAR ||--o{ TRY_ON_HISTORY : used_in
    
    USER {
        uuid id PK
        string phone UK
        string email UK
        string password_hash
        string nickname
        string avatar_url
        string plan_type
        timestamp created_at
        timestamp updated_at
    }
    
    AVATAR {
        uuid id PK
        uuid user_id FK
        string name
        string base_model
        json parameters
        boolean is_default
        timestamp created_at
        timestamp updated_at
    }
    
    TRY_ON_HISTORY {
        uuid id PK
        uuid user_id FK
        uuid avatar_id FK
        string item_type
        string item_image_url
        json result_data
        timestamp created_at
    }
```

### 6.2 数据定义语言

用户表（users）
```sql
-- 创建用户表
CREATE TABLE users (
    id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
    phone VARCHAR(20) UNIQUE,
    email VARCHAR(255) UNIQUE,
    password_hash VARCHAR(255) NOT NULL,
    nickname VARCHAR(100) NOT NULL,
    avatar_url TEXT,
    plan_type VARCHAR(20) DEFAULT 'free' CHECK (plan_type IN ('free', 'premium', 'vip')),
    created_at TIMESTAMP WITH TIME ZONE DEFAULT NOW(),
    updated_at TIMESTAMP WITH TIME ZONE DEFAULT NOW()
);

-- 创建索引
CREATE INDEX idx_users_phone ON users(phone);
CREATE INDEX idx_users_email ON users(email);

-- 设置权限
GRANT SELECT ON users TO anon;
GRANT ALL PRIVILEGES ON users TO authenticated;
```

形象表（avatars）
```sql
-- 创建形象表
CREATE TABLE avatars (
    id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
    user_id UUID NOT NULL REFERENCES users(id) ON DELETE CASCADE,
    name VARCHAR(100) NOT NULL,
    base_model VARCHAR(50) NOT NULL,
    parameters JSONB NOT NULL DEFAULT '{}',
    is_default BOOLEAN DEFAULT false,
    created_at TIMESTAMP WITH TIME ZONE DEFAULT NOW(),
    updated_at TIMESTAMP WITH TIME ZONE DEFAULT NOW()
);

-- 创建索引
CREATE INDEX idx_avatars_user_id ON avatars(user_id);
CREATE INDEX idx_avatars_default ON avatars(is_default) WHERE is_default = true;

-- 设置权限
GRANT SELECT ON avatars TO anon;
GRANT ALL PRIVILEGES ON avatars TO authenticated;
```

试穿历史表（try_on_history）
```sql
-- 创建试穿历史表
CREATE TABLE try_on_history (
    id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
    user_id UUID NOT NULL REFERENCES users(id) ON DELETE CASCADE,
    avatar_id UUID NOT NULL REFERENCES avatars(id) ON DELETE CASCADE,
    item_type VARCHAR(50) NOT NULL,
    item_image_url TEXT NOT NULL,
    result_data JSONB NOT NULL DEFAULT '{}',
    created_at TIMESTAMP WITH TIME ZONE DEFAULT NOW()
);

-- 创建索引
CREATE INDEX idx_try_on_history_user_id ON try_on_history(user_id);
CREATE INDEX idx_try_on_history_avatar_id ON try_on_history(avatar_id);
CREATE INDEX idx_try_on_history_created_at ON try_on_history(created_at DESC);

-- 设置权限
GRANT SELECT ON try_on_history TO anon;
GRANT ALL PRIVILEGES ON try_on_history TO authenticated;
```