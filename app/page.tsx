"use client";
import React, { useState, useEffect } from 'react';
import { Camera, MapPin, CheckCircle, XCircle, Clock, Bell, User, LogOut, QrCode, AlertCircle, Calendar, BookOpen, Menu, X, Award, TrendingUp } from 'lucide-react';

// Koordinat Masjid (contoh: SMKN 2 Singosari)
const MASJID_COORDS = {
  latitude: -7.8932,
  longitude: 112.6644
};

const RADIUS_METER = 5;

interface SholatSchedule {
  id: number;
  nama_sholat: string;
  waktu_mulai: string;
  waktu_selesai: string;
  status: 'upcoming' | 'active' | 'completed';
}

interface AbsensiHistory {
  id: number;
  sholat: string;
  waktu: string;
  status: string;
  tanggal: string;
}

interface Notification {
  id: number;
  message: string;
  type: 'warning' | 'info' | 'success';
  time: string;
}

export default function AbsensiSholatSiswa() {
  const [currentView, setCurrentView] = useState<'login' | 'dashboard' | 'scan'>('login');
  const [loginData, setLoginData] = useState({ nis: '', password: '' });
  const [userLocation, setUserLocation] = useState<{ lat: number; lng: number } | null>(null);
  const [distance, setDistance] = useState<number | null>(null);
  const [isInRange, setIsInRange] = useState(false);
  const [scanningQR, setScanningQR] = useState(false);
  const [showNotifications, setShowNotifications] = useState(false);
  const [showUserMenu, setShowUserMenu] = useState(false);
  const [showMobileMenu, setShowMobileMenu] = useState(false);

  // Data Siswa
  const [siswaInfo] = useState({
    nis: '2023RPL001',
    nama: 'Ahmad Fauzi',
    kelas: '11 RPL',
    jurusan: 'RPL'
  });

  // Jadwal Sholat Hari Ini
  const [jadwalSholat, setJadwalSholat] = useState<SholatSchedule[]>([
    { id: 1, nama_sholat: 'Dhuha', waktu_mulai: '07:00', waktu_selesai: '08:00', status: 'completed' },
    { id: 2, nama_sholat: 'Dhuhr', waktu_mulai: '12:00', waktu_selesai: '13:00', status: 'active' },
    { id: 3, nama_sholat: 'Ashar', waktu_mulai: '15:00', waktu_selesai: '16:00', status: 'upcoming' }
  ]);

  // Riwayat Absensi
  const [riwayatAbsensi] = useState<AbsensiHistory[]>([
    { id: 1, sholat: 'Dhuha', waktu: '07:15', status: 'Hadir', tanggal: '2025-11-14' },
    { id: 2, sholat: 'Dhuhr', waktu: '12:10', status: 'Hadir', tanggal: '2025-11-13' },
    { id: 3, sholat: 'Dhuha', waktu: '07:20', status: 'Hadir', tanggal: '2025-11-13' },
    { id: 4, sholat: 'Dhuhr', waktu: '12:15', status: 'Hadir', tanggal: '2025-11-12' }
  ]);

  // Notifikasi
  const [notifications, setNotifications] = useState<Notification[]>([
    { id: 1, message: 'Waktu Sholat Dhuhr telah tiba! Segera absen.', type: 'warning', time: '5 menit yang lalu' },
    { id: 2, message: 'Anda belum absen Sholat Dhuhr', type: 'warning', time: '10 menit yang lalu' }
  ]);

  // Statistik
  const totalHadir = riwayatAbsensi.filter(r => r.status === 'Hadir').length;
  const totalAbsensi = riwayatAbsensi.length;
  const persentaseKehadiran = totalAbsensi > 0 ? ((totalHadir / totalAbsensi) * 100).toFixed(0) : 0;

  // Hitung jarak menggunakan Haversine formula
  const calculateDistance = (lat1: number, lon1: number, lat2: number, lon2: number): number => {
    const R = 6371e3; // Radius bumi dalam meter
    const φ1 = (lat1 * Math.PI) / 180;
    const φ2 = (lat2 * Math.PI) / 180;
    const Δφ = ((lat2 - lat1) * Math.PI) / 180;
    const Δλ = ((lon2 - lon1) * Math.PI) / 180;

    const a = Math.sin(Δφ / 2) * Math.sin(Δφ / 2) +
              Math.cos(φ1) * Math.cos(φ2) *
              Math.sin(Δλ / 2) * Math.sin(Δλ / 2);
    const c = 2 * Math.atan2(Math.sqrt(a), Math.sqrt(1 - a));

    return R * c; // Jarak dalam meter
  };

  // Get User Location
  const getUserLocation = () => {
    if (navigator.geolocation) {
      navigator.geolocation.getCurrentPosition(
        (position) => {
          const { latitude, longitude } = position.coords;
          setUserLocation({ lat: latitude, lng: longitude });
          
          const dist = calculateDistance(
            latitude,
            longitude,
            MASJID_COORDS.latitude,
            MASJID_COORDS.longitude
          );
          
          setDistance(dist);
          setIsInRange(dist <= RADIUS_METER);
        },
        (error) => {
          console.error('Error getting location:', error);
          alert('Mohon aktifkan lokasi untuk melakukan absensi');
        }
      );
    } else {
      alert('Browser tidak mendukung geolocation');
    }
  };

  useEffect(() => {
    if (currentView === 'dashboard' || currentView === 'scan') {
      getUserLocation();
      const interval = setInterval(getUserLocation, 5000); // Update setiap 5 detik
      return () => clearInterval(interval);
    }
  }, [currentView]);

  // Check active prayer time
  useEffect(() => {
    const checkPrayerTime = () => {
      const now = new Date();
      const currentTime = now.getHours() * 60 + now.getMinutes();
      
      jadwalSholat.forEach(jadwal => {
        const [jamMulai, menitMulai] = jadwal.waktu_mulai.split(':').map(Number);
        const [jamSelesai, menitSelesai] = jadwal.waktu_selesai.split(':').map(Number);
        const waktuMulai = jamMulai * 60 + menitMulai;
        const waktuSelesai = jamSelesai * 60 + menitSelesai;
        
        if (currentTime >= waktuMulai && currentTime <= waktuSelesai) {
          // Cek apakah sudah ada notifikasi untuk sholat ini
          const hasNotification = notifications.some(n => n.message.includes(jadwal.nama_sholat));
          if (!hasNotification) {
            const newNotif: Notification = {
              id: Date.now(),
              message: `Waktu Sholat ${jadwal.nama_sholat} telah tiba! Segera absen.`,
              type: 'warning',
              time: 'Baru saja'
            };
            setNotifications(prev => [newNotif, ...prev]);
          }
        }
      });
    };

    const interval = setInterval(checkPrayerTime, 60000); // Check setiap menit
    checkPrayerTime(); // Check immediately
    return () => clearInterval(interval);
  }, [jadwalSholat, notifications]);

  const handleLogin = (e: React.FormEvent) => {
    e.preventDefault();
    if (loginData.nis && loginData.password) {
      setCurrentView('dashboard');
    }
  };

  const handleLogout = () => {
    setCurrentView('login');
    setShowUserMenu(false);
  };

  const handleScanQR = () => {
    if (!isInRange) {
      alert('Anda terlalu jauh dari masjid! Jarak maksimal 5 meter.');
      return;
    }
    setCurrentView('scan');
    setScanningQR(true);
    
    // Simulasi scan QR (dalam implementasi real, gunakan library QR scanner)
    setTimeout(() => {
      setScanningQR(false);
      alert('Absensi berhasil! Terima kasih telah menunaikan ibadah sholat.');
      setCurrentView('dashboard');
      
      // Add success notification
      const newNotif: Notification = {
        id: Date.now(),
        message: 'Absensi Sholat Dhuhr berhasil dicatat',
        type: 'success',
        time: 'Baru saja'
      };
      setNotifications(prev => [newNotif, ...prev]);
    }, 3000);
  };

  // Login Page
  const renderLogin = () => (
    <div className="min-h-screen bg-gradient-to-br from-blue-900 via-purple-900 to-indigo-900 flex items-center justify-center px-6">
      <div className="max-w-md w-full">
        <div className="text-center mb-8">
          <div className="w-20 h-20 bg-gradient-to-br from-blue-400 to-purple-500 rounded-2xl flex items-center justify-center mx-auto mb-6">
            <BookOpen className="w-10 h-10 text-white" />
          </div>
          <h2 className="text-4xl font-bold text-white mb-2">Absensi Sholat</h2>
          <p className="text-blue-200">Portal Siswa - SMKN 2 Singosari</p>
        </div>
        
        <div className="bg-white bg-opacity-10 backdrop-blur-lg rounded-2xl p-8 border border-white border-opacity-20">
          <form onSubmit={handleLogin} className="space-y-6">
            <div>
              <label className="block text-white font-medium mb-2">NIS</label>
              <input
                type="text"
                value={loginData.nis}
                onChange={(e) => setLoginData({ ...loginData, nis: e.target.value })}
                className="w-full px-4 py-3 bg-white bg-opacity-20 border border-white border-opacity-30 rounded-xl text-gray placeholder-blue-200 focus:outline-none focus:ring-2 focus:ring-blue-400"
                placeholder="Masukkan NIS"
                required
              />
            </div>
            
            <div>
              <label className="block text-white font-medium mb-2">Password</label>
              <input
                type="password"
                value={loginData.password}
                onChange={(e) => setLoginData({ ...loginData, password: e.target.value })}
                className="w-full px-4 py-3 bg-white bg-opacity-20 border border-white border-opacity-30 rounded-xl text-gray placeholder-blue-200 focus:outline-none focus:ring-2 focus:ring-blue-400"
                placeholder="Masukkan password"
                required
              />
            </div>
            
            <button
              type="submit"
              className="w-full bg-gradient-to-r from-blue-500 to-purple-600 text-white py-4 rounded-xl font-semibold text-lg hover:shadow-2xl hover:scale-105 transition transform"
            >
              Login
            </button>
          </form>
          
          <div className="mt-6 text-center">
            <a href="#" className="text-blue-300 hover:text-white text-sm">Lupa password?</a>
          </div>
        </div>
        
        <div className="mt-8 text-center text-blue-200 text-sm">
          <p>Demo: NIS dan password bebas</p>
        </div>
      </div>
    </div>
  );

  // Dashboard
  const renderDashboard = () => {
    const activeSholat = jadwalSholat.find(j => j.status === 'active');
    
    return (
      <div className="min-h-screen bg-gray-50">
        {/* Navbar */}
        <nav className="fixed w-full bg-white shadow-md z-50">
          <div className="max-w-7xl mx-auto px-4 sm:px-6">
            <div className="flex justify-between items-center h-16">
              <div className="flex items-center gap-3">
                <div className="w-10 h-10 bg-gradient-to-br from-blue-600 to-purple-600 rounded-lg flex items-center justify-center">
                  <BookOpen className="w-6 h-6 text-white" />
                </div>
                <div>
                  <h1 className="text-lg font-bold text-gray-800">Absensi Sholat</h1>
                  <p className="text-xs text-gray-500">Portal Siswa</p>
                </div>
              </div>
              
              <div className="flex items-center gap-2 sm:gap-4">
                <button 
                  onClick={() => setShowNotifications(!showNotifications)}
                  className="p-2 hover:bg-gray-100 rounded-lg relative"
                >
                  <Bell className="w-5 h-5 text-gray-600" />
                  {notifications.length > 0 && (
                    <span className="absolute top-1 right-1 w-5 h-5 bg-red-500 rounded-full text-white text-xs flex items-center justify-center">
                      {notifications.length}
                    </span>
                  )}
                </button>
                
                <div className="relative">
                  <button 
                    onClick={() => setShowUserMenu(!showUserMenu)}
                    className="flex items-center gap-2 p-2 hover:bg-gray-100 rounded-lg"
                  >
                    <div className="w-8 h-8 bg-gradient-to-br from-blue-600 to-purple-600 rounded-full flex items-center justify-center">
                      <span className="text-white text-sm font-bold">A</span>
                    </div>
                    <div className="hidden sm:block text-left">
                      <p className="text-sm font-semibold text-gray-800">{siswaInfo.nama}</p>
                      <p className="text-xs text-gray-500">{siswaInfo.kelas}</p>
                    </div>
                  </button>
                  
                  {showUserMenu && (
                    <div className="absolute right-0 mt-2 w-48 bg-white rounded-xl shadow-lg border py-2">
                      <div className="px-4 py-2 border-b">
                        <p className="text-sm font-semibold">{siswaInfo.nama}</p>
                        <p className="text-xs text-gray-500">{siswaInfo.nis}</p>
                      </div>
                      <button onClick={handleLogout} className="w-full px-4 py-2 text-left hover:bg-gray-50 flex items-center gap-2 text-red-600">
                        <LogOut className="w-4 h-4" />
                        <span className="text-sm">Logout</span>
                      </button>
                    </div>
                  )}
                </div>
              </div>
            </div>
          </div>
        </nav>

        {/* Notifications Panel */}
        {showNotifications && (
          <div className="fixed right-4 top-20 w-80 bg-white rounded-xl shadow-2xl border z-40 max-h-96 overflow-y-auto">
            <div className="p-4 border-b">
              <h3 className="font-bold text-gray-800">Notifikasi</h3>
            </div>
            <div className="divide-y">
              {notifications.map(notif => (
                <div key={notif.id} className={`p-4 hover:bg-gray-50 ${notif.type === 'warning' ? 'bg-yellow-50' : notif.type === 'success' ? 'bg-green-50' : ''}`}>
                  <div className="flex items-start gap-3">
                    {notif.type === 'warning' && <AlertCircle className="w-5 h-5 text-yellow-600 mt-1" />}
                    {notif.type === 'success' && <CheckCircle className="w-5 h-5 text-green-600 mt-1" />}
                    {notif.type === 'info' && <Bell className="w-5 h-5 text-blue-600 mt-1" />}
                    <div className="flex-1">
                      <p className="text-sm text-gray-800">{notif.message}</p>
                      <p className="text-xs text-gray-500 mt-1">{notif.time}</p>
                    </div>
                  </div>
                </div>
              ))}
            </div>
          </div>
        )}

        {/* Main Content */}
        <div className="pt-20 px-4 sm:px-6 pb-12 max-w-7xl mx-auto">
          {/* Alert Waktu Sholat */}
          {activeSholat && (
            <div className="bg-gradient-to-r from-orange-500 to-red-500 rounded-xl p-6 text-white shadow-xl mb-6 animate-pulse">
              <div className="flex items-center justify-between">
                <div className="flex items-center gap-4">
                  <AlertCircle className="w-8 h-8" />
                  <div>
                    <h3 className="text-xl font-bold">Waktu Sholat {activeSholat.nama_sholat}!</h3>
                    <p className="text-sm opacity-90">Segera lakukan absensi sebelum waktu berakhir</p>
                  </div>
                </div>
                <button 
                  onClick={handleScanQR}
                  className="bg-white text-orange-600 px-6 py-3 rounded-lg font-semibold hover:shadow-lg transition"
                >
                  Absen Sekarang
                </button>
              </div>
            </div>
          )}

          {/* Location Status */}
          <div className={`rounded-xl p-6 mb-6 ${isInRange ? 'bg-green-50 border-2 border-green-500' : 'bg-red-50 border-2 border-red-500'}`}>
            <div className="flex items-center justify-between">
              <div className="flex items-center gap-4">
                <MapPin className={`w-8 h-8 ${isInRange ? 'text-green-600' : 'text-red-600'}`} />
                <div>
                  <h3 className="text-lg font-bold text-gray-800">Status Lokasi</h3>
                  <p className="text-sm text-gray-600">
                    {distance !== null ? (
                      <>
                        Jarak dari masjid: <span className="font-semibold">{distance.toFixed(1)} meter</span>
                        {isInRange ? ' ✓ Dalam jangkauan' : ' ✗ Terlalu jauh'}
                      </>
                    ) : (
                      'Mengambil lokasi...'
                    )}
                  </p>
                </div>
              </div>
              {isInRange ? (
                <CheckCircle className="w-8 h-8 text-green-600" />
              ) : (
                <XCircle className="w-8 h-8 text-red-600" />
              )}
            </div>
          </div>

          {/* Statistik */}
          <div className="grid grid-cols-1 sm:grid-cols-3 gap-6 mb-6">
            <div className="bg-white rounded-xl p-6 shadow-lg border-l-4 border-blue-500">
              <div className="flex items-center justify-between">
                <div>
                  <p className="text-gray-500 text-sm font-medium">Total Absensi</p>
                  <p className="text-3xl font-bold text-gray-800 mt-2">{totalAbsensi}</p>
                </div>
                <Calendar className="w-12 h-12 text-blue-500 opacity-80" />
              </div>
            </div>
            
            <div className="bg-white rounded-xl p-6 shadow-lg border-l-4 border-green-500">
              <div className="flex items-center justify-between">
                <div>
                  <p className="text-gray-500 text-sm font-medium">Kehadiran</p>
                  <p className="text-3xl font-bold text-green-600 mt-2">{totalHadir}</p>
                </div>
                <CheckCircle className="w-12 h-12 text-green-500 opacity-80" />
              </div>
            </div>
            
            <div className="bg-white rounded-xl p-6 shadow-lg border-l-4 border-purple-500">
              <div className="flex items-center justify-between">
                <div>
                  <p className="text-gray-500 text-sm font-medium">Persentase</p>
                  <p className="text-3xl font-bold text-purple-600 mt-2">{persentaseKehadiran}%</p>
                </div>
                <TrendingUp className="w-12 h-12 text-purple-500 opacity-80" />
              </div>
            </div>
          </div>

          {/* Jadwal Sholat Hari Ini */}
          <div className="bg-white rounded-xl shadow-lg p-6 mb-6">
            <h2 className="text-2xl font-bold text-gray-800 mb-4 flex items-center gap-2">
              <Clock className="w-6 h-6 text-blue-600" />
              Jadwal Sholat Hari Ini
            </h2>
            <div className="space-y-3">
              {jadwalSholat.map(jadwal => (
                <div 
                  key={jadwal.id} 
                  className={`p-4 rounded-lg border-2 ${
                    jadwal.status === 'active' ? 'bg-orange-50 border-orange-500' :
                    jadwal.status === 'completed' ? 'bg-gray-50 border-gray-300' :
                    'bg-blue-50 border-blue-300'
                  }`}
                >
                  <div className="flex items-center justify-between">
                    <div>
                      <h3 className="font-bold text-lg">{jadwal.nama_sholat}</h3>
                      <p className="text-sm text-gray-600">
                        {jadwal.waktu_mulai} - {jadwal.waktu_selesai}
                      </p>
                    </div>
                    <div className="text-right">
                      <span className={`px-3 py-1 rounded-full text-xs font-semibold ${
                        jadwal.status === 'active' ? 'bg-orange-500 text-white' :
                        jadwal.status === 'completed' ? 'bg-gray-400 text-white' :
                        'bg-blue-500 text-white'
                      }`}>
                        {jadwal.status === 'active' ? 'Berlangsung' :
                         jadwal.status === 'completed' ? 'Selesai' : 'Akan Datang'}
                      </span>
                    </div>
                  </div>
                </div>
              ))}
            </div>
          </div>

          {/* Riwayat Absensi */}
          <div className="bg-white rounded-xl shadow-lg p-6">
            <h2 className="text-2xl font-bold text-gray-800 mb-4 flex items-center gap-2">
              <BookOpen className="w-6 h-6 text-blue-600" />
              Riwayat Absensi
            </h2>
            <div className="overflow-x-auto">
              <table className="w-full">
                <thead>
                  <tr className="bg-gray-50 border-b-2">
                    <th className="text-left p-4 text-sm font-semibold">Tanggal</th>
                    <th className="text-left p-4 text-sm font-semibold">Sholat</th>
                    <th className="text-left p-4 text-sm font-semibold">Waktu</th>
                    <th className="text-left p-4 text-sm font-semibold">Status</th>
                  </tr>
                </thead>
                <tbody>
                  {riwayatAbsensi.map(item => (
                    <tr key={item.id} className="border-b hover:bg-gray-50">
                      <td className="p-4 text-sm">
                        {new Date(item.tanggal).toLocaleDateString('id-ID', { 
                          day: 'numeric', 
                          month: 'short', 
                          year: 'numeric' 
                        })}
                      </td>
                      <td className="p-4 text-sm font-medium">{item.sholat}</td>
                      <td className="p-4 text-sm">{item.waktu}</td>
                      <td className="p-4">
                        <span className="px-3 py-1 bg-green-100 text-green-700 rounded-full text-xs font-semibold">
                          {item.status}
                        </span>
                      </td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          </div>
        </div>

        {/* Floating Scan Button */}
        {activeSholat && isInRange && (
          <button
            onClick={handleScanQR}
            className="fixed bottom-6 right-6 w-16 h-16 bg-gradient-to-r from-blue-600 to-purple-600 text-white rounded-full shadow-2xl hover:scale-110 transition transform flex items-center justify-center z-50"
          >
            <QrCode className="w-8 h-8" />
          </button>
        )}
      </div>
    );
  };

  // Scan QR Page
  const renderScanQR = () => (
    <div className="min-h-screen bg-gray-900 flex items-center justify-center px-6">
      <div className="max-w-md w-full">
        <div className="text-center mb-8">
          <button 
            onClick={() => {
              setScanningQR(false);
              setCurrentView('dashboard');
            }}
            className="mb-6 text-white hover:text-gray-300 flex items-center gap-2 mx-auto"
          >
            <X className="w-5 h-5" />
            Tutup
          </button>
          
          <h2 className="text-3xl font-bold text-white mb-2">Scan QR Code</h2>
          <p className="text-gray-400">Arahkan kamera ke QR Code untuk absen</p>
        </div>

        <div className="bg-white rounded-2xl p-8 text-center">
          {scanningQR ? (
            <div className="space-y-6">
              <div className="w-64 h-64 bg-gradient-to-br from-blue-500 to-purple-600 rounded-xl mx-auto flex items-center justify-center animate-pulse">
                <Camera className="w-32 h-32 text-white opacity-50" />
              </div>
              <div className="space-y-2">
                <div className="flex items-center justify-center gap-2">
                  <div className="w-3 h-3 bg-blue-600 rounded-full animate-bounce"></div>
                  <div className="w-3 h-3 bg-blue-600 rounded-full animate-bounce" style={{ animationDelay: '0.2s' }}></div>
                  <div className="w-3 h-3 bg-blue-600 rounded-full animate-bounce" style={{ animationDelay: '0.4s' }}></div>
                </div>
                <p className="text-gray-600 font-medium">Sedang memindai QR Code...</p>
              </div>
            </div>
          ) : (
            <div className="space-y-6">
              <QrCode className="w-32 h-32 text-blue-600 mx-auto" />
              <p className="text-gray-600">Tekan tombol untuk mulai scan</p>
              <button
                onClick={handleScanQR}
                className="w-full bg-gradient-to-r from-blue-600 to-purple-600 text-white py-4 rounded-xl font-semibold hover:shadow-lg transition"
              >
                Mulai Scan
              </button>
            </div>
          )}
        </div>

        {/* Location Info */}
        <div className={`mt-6 p-4 rounded-xl ${isInRange ? 'bg-green-900 bg-opacity-50' : 'bg-red-900 bg-opacity-50'}`}>
          <div className="flex items-center gap-3 text-white">
            <MapPin className="w-5 h-5" />
            <div>
              <p className="text-sm font-medium">
                {isInRange ? '✓ Lokasi Valid' : '✗ Lokasi Tidak Valid'}
              </p>
              <p className="text-xs opacity-80">
                Jarak: {distance?.toFixed(1)} meter dari masjid
              </p>
            </div>
          </div>
        </div>
      </div>
    </div>
  );

  // Render berdasarkan currentView
  if (currentView === 'login') return renderLogin();
  if (currentView === 'scan') return renderScanQR();
  return renderDashboard();
}