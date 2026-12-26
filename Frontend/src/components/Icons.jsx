import {
  FiArrowUpRight,
  FiBell,
  FiBriefcase,
  FiCamera,
  FiChevronDown,
  FiCoffee,
  FiCreditCard,
  FiDollarSign,
  FiEye,
  FiGrid,
  FiLock,
  FiLogOut,
  FiMail,
  FiPlus,
  FiSearch,
  FiSettings,
  FiShoppingBag,
  FiTag,
  FiTrash2,
  FiTrendingUp,
  FiUser,
} from 'react-icons/fi';
import { FaCarSide, FaPiggyBank, FaUtensils } from 'react-icons/fa';
import { PiBasketLight, PiSparkle } from 'react-icons/pi';

const icons = {
  arrow: FiArrowUpRight,
  bag: FiShoppingBag,
  basket: PiBasketLight,
  bell: FiBell,
  briefcase: FiBriefcase,
  camera: FiCamera,
  car: FaCarSide,
  piggy: FaPiggyBank,
  chart: FiTrendingUp,
  coffee: FiCoffee,
  down: FiChevronDown,
  eye: FiEye,
  grid: FiGrid,
  lock: FiLock,
  logout: FiLogOut,
  mail: FiMail,
  plus: FiPlus,
  search: FiSearch,
  settings: FiSettings,
  spark: PiSparkle,
  tag: FiTag,
  trash: FiTrash2,
  utensils: FaUtensils,
  user: FiUser,
  wallet: FiDollarSign,
  card: FiCreditCard,
};

export default function Icon({ name, size = 20, className }) {
  const IconComponent = icons[name] || PiSparkle;
  return <IconComponent aria-hidden="true" size={size} className={className} />;
}
