import React from 'react';
import { HashRouter, Routes, Route } from 'react-router-dom';
import { AuthProvider } from './context/AuthContext';
import Navbar from './components/Navbar';
import { Toast } from './components/Toast';
import Home from './pages/Home';
import Login from './pages/Login';
import Register from './pages/Register';
import Library from './pages/Library';
import WorkPage from './pages/WorkPage';
import ChapterPage from './pages/ChapterPage';
import ProfilePage from './pages/ProfilePage';
import Dashboard from './pages/Dashboard';
import PostPage from './pages/PostPage';
import './index.css';

export default function App() {
  return (
    <AuthProvider>
      <HashRouter>
        <Navbar />
        <Routes>
          <Route path="/" element={<Home />} />
          <Route path="/login" element={<Login />} />
          <Route path="/register" element={<Register />} />
          <Route path="/library" element={<Library />} />
          <Route path="/works/:id" element={<WorkPage />} />
          <Route path="/works/:workId/chapters/:chapterId" element={<ChapterPage />} />
          <Route path="/profile/:id" element={<ProfilePage />} />
          <Route path="/dashboard" element={<Dashboard />} />
          <Route path="/post/:id" element={<PostPage />} />
        </Routes>
        <Toast />
      </HashRouter>
    </AuthProvider>
  );
}
