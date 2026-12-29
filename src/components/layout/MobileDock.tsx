import { Link, useLocation } from 'react-router-dom';
import { HelpCircle, Home, Mail, SearchCheck, Sparkles, User } from 'lucide-react';
import { motion } from 'framer-motion';
import { useAuth } from '../../context/AuthContext';
import { cn } from '../../utils/format';

export function MobileDock() {
  const { pathname } = useLocation();
  const { isAuthenticated } = useAuth();
  if (pathname === '/signin') return null;

  const items = [
    { to: '/', label: 'Home', icon: Home, active: pathname === '/' },
    { to: '/products', label: 'Solutions', icon: Sparkles, active: pathname.startsWith('/products') },
    { to: '/osint', label: 'OSINT', icon: SearchCheck, active: pathname.startsWith('/osint') },
    { to: '/faq', label: 'FAQ', icon: HelpCircle, active: pathname === '/faq' },
    { to: '/contact', label: 'Contact', icon: Mail, active: pathname === '/contact' },
    {
      to: isAuthenticated ? '/dashboard' : '/signin',
      label: isAuthenticated ? 'Dashboard' : 'Sign in',
      icon: User,
      active: pathname === '/signin' || pathname === '/dashboard',
    },
  ];

  return (
    <div
      role="toolbar"
      aria-label="Mobile navigation dock"
      className="mobile-dock-root fixed inset-x-0 bottom-4 z-[380] flex justify-center px-4 transition-[opacity,transform] duration-300 lg:hidden"
    >
      <div className="navbar-pill flex items-center gap-1.5 rounded-full px-2.5 py-2">
        {items.map((item) => {
          const Icon = item.icon;
          return (
            <Link
              key={item.to}
              to={item.to}
              aria-label={item.label}
              className={cn(
                'relative flex h-10 w-10 items-center justify-center rounded-full transition-colors',
                item.active ? 'text-white' : 'text-zinc-400 hover:text-white'
              )}
            >
              {item.active && (
                <motion.span
                  layoutId="mobile-dock-active"
                  transition={{ type: 'spring', stiffness: 380, damping: 30 }}
                  className="absolute inset-0 -z-10 rounded-full border border-red-500/65 bg-red-500/18 shadow-[0_0_16px_rgba(239,68,68,0.4)]"
                />
              )}
              <Icon className="h-[18px] w-[18px]" />
            </Link>
          );
        })}
      </div>
    </div>
  );
}
