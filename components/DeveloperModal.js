import React from 'react';
import { createPortal } from 'react-dom';
import { User, Globe, Link, Mail, X } from 'lucide-react';

export default function DeveloperModal({ isOpen, onClose }) {
  if (!isOpen) return null;

  return createPortal(
    <div className="fixed inset-0 z-[9999] flex items-center justify-center bg-midnight/20 backdrop-blur-sm animate-in fade-in duration-300 p-4">
      <div 
        className="bg-white rounded-[2.5rem] shadow-2xl border border-midnight/5 w-full max-w-md overflow-hidden animate-in zoom-in-95 duration-300 relative text-left"
        onClick={(e) => e.stopPropagation()}
      >
        {/* Header Section */}
        <div className="bg-gradient-to-br from-harbor to-midnight px-8 py-10 text-white relative">
          <button 
            onClick={onClose}
            className="absolute top-6 right-6 p-2 rounded-full bg-white/10 hover:bg-white/20 transition-all z-10"
            aria-label="Close Profile Modal"
          >
            <X size={20} />
          </button>
          
          <div className="w-20 h-20 bg-white/10 rounded-3xl backdrop-blur-md border border-white/20 flex items-center justify-center mb-4">
            <User size={40} className="text-white/80" />
          </div>
          
          <h2 className="font-heading font-bold text-3xl tracking-tight">K. Niranjan Varma</h2>
          <p className="text-white/60 font-medium text-sm mt-1 uppercase tracking-widest font-body">Machine Learning Engineer | Python Developer</p>
        </div>

        {/* Content Section */}
        <div className="p-8 space-y-4 bg-fog/20">
          <a 
            href="mailto:niranjankamarouthu@gmail.com"
            className="flex items-center gap-4 p-4 rounded-2xl bg-white hover:bg-harbor/5 border border-midnight/5 transition-all group"
          >
            <div className="w-10 h-10 rounded-xl bg-harbor/5 flex items-center justify-center text-harbor shadow-sm group-hover:scale-110 transition-transform">
              <Mail size={20} />
            </div>
            <div>
              <div className="text-[10px] text-midnight/40 font-bold uppercase tracking-widest">Email</div>
              <div className="text-sm font-bold text-midnight tracking-tight">niranjankamarouthu@gmail.com</div>
            </div>
          </a>

          <a 
            href="https://github.com/niranjanniru-max" 
            target="_blank"
            rel="noopener noreferrer"
            className="flex items-center gap-4 p-4 rounded-2xl bg-white hover:bg-harbor/5 border border-midnight/5 transition-all group"
          >
            <div className="w-10 h-10 rounded-xl bg-harbor/5 flex items-center justify-center text-harbor shadow-sm group-hover:scale-110 transition-transform">
              <Globe size={20} />
            </div>
            <div>
              <div className="text-[10px] text-midnight/40 font-bold uppercase tracking-widest">GitHub</div>
              <div className="text-sm font-bold text-midnight tracking-tight">/niranjanniru-max</div>
            </div>
          </a>

          <a 
            href="https://www.linkedin.com/in/niranjan-varma-710a333b1/" 
            target="_blank"
            rel="noopener noreferrer"
            className="flex items-center gap-4 p-4 rounded-2xl bg-white hover:bg-harbor/5 border border-midnight/5 transition-all group"
          >
            <div className="w-10 h-10 rounded-xl bg-harbor/5 flex items-center justify-center text-harbor shadow-sm group-hover:scale-110 transition-transform">
              <Link size={20} />
            </div>
            <div>
              <div className="text-[10px] text-midnight/40 font-bold uppercase tracking-widest">LinkedIn</div>
              <div className="text-sm font-bold text-midnight tracking-tight">Niranjan Varma</div>
            </div>
          </a>
        </div>

        {/* Footer */}
        <div className="px-8 pb-8 flex justify-center bg-fog/20">
          <p className="text-[10px] text-midnight/20 font-mono text-center font-bold tracking-tighter">
            &copy; {new Date().getFullYear()} HANDCRAFTED WITH PASSION
          </p>
        </div>
      </div>
    </div>,
    document.body
  );
}
