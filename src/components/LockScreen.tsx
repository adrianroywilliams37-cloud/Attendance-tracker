import React, { useState, useEffect } from 'react';
import { useAttendance } from '../context/AttendanceContext';
import { Shield, Fingerprint, Lock, RotateCcw, AlertCircle } from 'lucide-react';
import { motion, AnimatePresence } from 'motion/react';

export const LockScreen: React.FC = () => {
  const { settings, unlockApp, simulateBiometricUnlock, isLocked } = useAttendance();
  const [pin, setPin] = useState('');
  const [error, setError] = useState(false);
  const [biometricScanning, setBiometricScanning] = useState(false);
  const [biometricSuccess, setBiometricSuccess] = useState(false);

  useEffect(() => {
    // Automatically trigger simulated biometric if enabled
    if (isLocked && settings.biometricEnabled && settings.biometricRegistered) {
      handleBiometricClick();
    }
  }, [isLocked, settings.biometricEnabled, settings.biometricRegistered]);

  if (!isLocked) return null;

  const handleKeyPress = (num: string) => {
    setError(false);
    if (pin.length < 4) {
      const newPin = pin + num;
      setPin(newPin);
      
      // If reached 4 digits, try to unlock
      if (newPin.length === 4) {
        setTimeout(() => {
          const success = unlockApp(newPin);
          if (!success) {
            setError(true);
            setPin('');
            // Gentle vibration if supported
            if (navigator.vibrate) navigator.vibrate(100);
          }
        }, 150);
      }
    }
  };

  const handleBackspace = () => {
    setError(false);
    setPin(pin.slice(0, -1));
  };

  const handleBiometricClick = () => {
    if (!settings.biometricEnabled || !settings.biometricRegistered) return;
    
    setBiometricScanning(true);
    setError(false);
    
    // Simulate high-tech biometric scanning
    setTimeout(() => {
      setBiometricScanning(false);
      const success = simulateBiometricUnlock();
      if (success) {
        setBiometricSuccess(true);
        if (navigator.vibrate) navigator.vibrate([50, 50]);
      } else {
        setError(true);
      }
    }, 1200);
  };

  return (
    <div id="lock-screen" className="fixed inset-0 z-999 bg-zinc-50 dark:bg-zinc-950 flex flex-col justify-between p-6 overflow-hidden">
      {/* Top Section */}
      <div className="flex flex-col items-center mt-12">
        <div className="w-16 h-16 bg-indigo-500/10 dark:bg-indigo-500/5 rounded-2xl flex items-center justify-center text-indigo-600 dark:text-indigo-400 mb-4 shadow-sm">
          <Lock className="w-7 h-7" />
        </div>
        <h2 className="text-xl font-bold text-zinc-800 dark:text-zinc-100">App Locked</h2>
        <p className="text-sm text-zinc-500 dark:text-zinc-400 mt-1">
          {settings.biometricEnabled ? 'Scan fingerprint or enter security PIN' : 'Enter security PIN to continue'}
        </p>

        {/* PIN Indicators */}
        <div className="flex justify-center gap-4 mt-10">
          {[0, 1, 2, 3].map((index) => (
            <motion.div
              key={index}
              animate={error ? { x: [0, -10, 10, -10, 10, 0] } : {}}
              transition={{ duration: 0.4 }}
              className={`w-4 h-4 rounded-full border-2 transition-all duration-150 ${
                pin.length > index
                  ? 'bg-indigo-600 border-indigo-600 dark:bg-indigo-400 dark:border-indigo-400 scale-110'
                  : error
                  ? 'border-rose-500 bg-rose-500/20'
                  : 'border-zinc-300 dark:border-zinc-700 bg-transparent'
              }`}
            />
          ))}
        </div>
        
        {error && (
          <p className="text-xs text-rose-500 dark:text-rose-400 font-medium mt-3 flex items-center gap-1">
            <AlertCircle className="w-3.5 h-3.5" /> Incorrect passcode. Try again.
          </p>
        )}
      </div>

      {/* Biometric Scanning Overlay */}
      <AnimatePresence>
        {biometricScanning && (
          <motion.div 
            initial={{ opacity: 0 }}
            animate={{ opacity: 1 }}
            exit={{ opacity: 0 }}
            className="fixed inset-0 bg-zinc-950/80 backdrop-blur-md z-50 flex flex-col items-center justify-center"
          >
            <div className="relative flex flex-col items-center">
              <motion.div
                animate={{ scale: [1, 1.1, 1] }}
                transition={{ repeat: Infinity, duration: 1.5 }}
                className="w-24 h-24 rounded-full bg-indigo-500/10 border border-indigo-500/30 flex items-center justify-center text-indigo-400 mb-6"
              >
                <Fingerprint className="w-12 h-12" />
              </motion.div>
              <h3 className="text-white font-semibold text-lg">Verifying Identity</h3>
              <p className="text-indigo-300 text-xs mt-1 animate-pulse">Scanning fingerprint sensor...</p>
              
              {/* Scan effect lines */}
              <motion.div 
                animate={{ top: ['20%', '60%', '20%'] }}
                transition={{ repeat: Infinity, duration: 1.5, ease: 'easeInOut' }}
                className="absolute w-20 h-0.5 bg-indigo-400 blur-sm top-1/4 left-1/2 -translate-x-1/2"
              />
            </div>
          </motion.div>
        )}
      </AnimatePresence>

      {/* Keypad Section */}
      <div className="max-w-sm w-full mx-auto mb-12 flex flex-col gap-4">
        <div className="grid grid-cols-3 gap-y-4 gap-x-6 text-center">
          {['1', '2', '3', '4', '5', '6', '7', '8', '9'].map((num) => (
            <button
              key={num}
              onClick={() => handleKeyPress(num)}
              className="w-16 h-16 mx-auto rounded-full bg-zinc-100 dark:bg-zinc-900 active:bg-zinc-200 dark:active:bg-zinc-800 text-2xl font-semibold text-zinc-800 dark:text-zinc-200 flex items-center justify-center shadow-sm select-none transition-all focus:outline-none"
            >
              {num}
            </button>
          ))}
          
          {/* Bottom row: Fingerprint (left), 0 (center), Backspace (right) */}
          <button
            onClick={handleBiometricClick}
            disabled={!settings.biometricEnabled || !settings.biometricRegistered}
            className={`w-16 h-16 mx-auto rounded-full flex items-center justify-center focus:outline-none transition-all ${
              settings.biometricEnabled && settings.biometricRegistered
                ? 'bg-indigo-50 dark:bg-indigo-950/40 text-indigo-600 dark:text-indigo-400 active:bg-indigo-100'
                : 'opacity-20 text-zinc-400 cursor-not-allowed'
            }`}
          >
            <Fingerprint className="w-6 h-6" />
          </button>

          <button
            onClick={() => handleKeyPress('0')}
            className="w-16 h-16 mx-auto rounded-full bg-zinc-100 dark:bg-zinc-900 active:bg-zinc-200 dark:active:bg-zinc-800 text-2xl font-semibold text-zinc-800 dark:text-zinc-200 flex items-center justify-center shadow-sm select-none focus:outline-none transition-all"
          >
            0
          </button>

          <button
            onClick={handleBackspace}
            disabled={pin.length === 0}
            className={`w-16 h-16 mx-auto rounded-full flex items-center justify-center focus:outline-none transition-all ${
              pin.length > 0 
                ? 'bg-zinc-100 dark:bg-zinc-900 active:bg-zinc-200 text-zinc-800 dark:text-zinc-200'
                : 'opacity-20 text-zinc-400'
            }`}
          >
            <RotateCcw className="w-5 h-5" />
          </button>
        </div>
      </div>
    </div>
  );
};
