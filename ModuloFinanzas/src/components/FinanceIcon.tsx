import React from 'react';
import {
  Utensils,
  Car,
  Home,
  Heart,
  Gamepad2,
  GraduationCap,
  ShoppingBag,
  Zap,
  PiggyBank,
  Briefcase,
  Laptop,
  TrendingUp,
  CircleDot,
  Shield,
  Plane,
  Dumbbell,
  Wifi,
  Tv,
  CreditCard,
  Gift,
  Sparkles,
  Wallet
} from 'lucide-react';

interface FinanceIconProps {
  name: string;
  className?: string;
}

export const FinanceIcon: React.FC<FinanceIconProps> = ({ name, className = 'w-4 h-4' }) => {
  switch (name.toLowerCase()) {
    case 'utensils':
    case 'comida':
      return <Utensils className={className} />;
    case 'car':
    case 'transporte':
      return <Car className={className} />;
    case 'home':
    case 'vivienda':
      return <Home className={className} />;
    case 'heart':
    case 'salud':
      return <Heart className={className} />;
    case 'gamepad':
    case 'ocio':
      return <Gamepad2 className={className} />;
    case 'graduation-cap':
    case 'educacion':
      return <GraduationCap className={className} />;
    case 'shopping-bag':
    case 'compras':
      return <ShoppingBag className={className} />;
    case 'zap':
    case 'servicios':
      return <Zap className={className} />;
    case 'piggy-bank':
    case 'ahorro':
      return <PiggyBank className={className} />;
    case 'briefcase':
    case 'sueldo':
      return <Briefcase className={className} />;
    case 'laptop':
    case 'freelance':
      return <Laptop className={className} />;
    case 'trending-up':
    case 'inversion':
      return <TrendingUp className={className} />;
    case 'shield':
      return <Shield className={className} />;
    case 'plane':
      return <Plane className={className} />;
    case 'dumbbell':
      return <Dumbbell className={className} />;
    case 'wifi':
      return <Wifi className={className} />;
    case 'tv':
      return <Tv className={className} />;
    case 'credit-card':
      return <CreditCard className={className} />;
    case 'gift':
      return <Gift className={className} />;
    case 'sparkles':
      return <Sparkles className={className} />;
    case 'wallet':
      return <Wallet className={className} />;
    default:
      return <CircleDot className={className} />;
  }
};
