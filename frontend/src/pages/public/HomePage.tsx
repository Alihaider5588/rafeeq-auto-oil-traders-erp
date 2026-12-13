import React, { useEffect, useState } from 'react';
import { Link, useNavigate } from 'react-router-dom';
import { api, getMediaUrl } from '../../services/api';
import {
  Droplet,
  ShieldCheck,
  Truck,
  CheckCircle2,
  ArrowRight,
  Search,
  Phone,
  Sparkles,
  Layers,
  Wrench,
  Gauge,
  Tag,
  ShoppingBag,
  Award,
  Clock,
  MapPin,
  Send,
  Star,
  ChevronDown,
  Car,
  Fuel,
  Check,
  Zap,
  HelpCircle,
  FileText,
  Maximize2,
  X
} from 'lucide-react';
import { useCart } from '../../context/CartContext';
import { OnlineOrderModal } from '../../components/public/OnlineOrderModal';
import { stripAllInternalTags } from '../../utils/tagUtils';

interface PublicProduct {
  id: string;
  name: string;
  sku: string;
  brand: string;
  category: string;
  unit: string;
  unitSymbol: string;
  primaryUnit: string | null;
  conversionFactor: number;
  description: string;
  specifications: string;
  imageUrl: string | null;
  inStock: boolean;
  publicPrice: number | null;
  showPublicPrice: boolean;
}

interface PublicCategory {
  id: string;
  name: string;
  description: string;
  productCount: number;
}

export const HomePage: React.FC = () => {
  const navigate = useNavigate();
  const { addToCart } = useCart();
  const [products, setProducts] = useState<PublicProduct[]>([]);
  const [categories, setCategories] = useState<PublicCategory[]>([]);
  const [loading, setLoading] = useState(true);
  const [searchQuery, setSearchQuery] = useState('');
  const [selectedProductForOrder, setSelectedProductForOrder] = useState<PublicProduct | null>(null);

  // Interactive Vehicle Lube Finder Tab State
  const [activeVehicleTab, setActiveVehicleTab] = useState<'small_car' | 'sedan' | 'diesel' | 'tractor' | 'bike'>('small_car');
  const [activeHeroVisual, setActiveHeroVisual] = useState<'warehouse' | 'fleet' | 'pouring'>('warehouse');
  const [lightboxImage, setLightboxImage] = useState<{ src: string; title: string; caption: string } | null>(null);

  const [company, setCompany] = useState<any>({
    phone: '0306-9258573 / 0327-7497457',
    whatsapp: '0306-9258573',
    proprietorNames: 'M. Shafiq & Haji Muhammad Rafiq',
    operationalAreas: 'Okara, Sahiwal, Kasur',
    address: '54-Stop Near MCB Bank, Dipalpur Road, Okara',
  });

  useEffect(() => {
    const fetchData = async () => {
      try {
        const [prodRes, catRes, compRes] = await Promise.all([
          api.get('/public/products?limit=8'),
          api.get('/public/categories'),
          api.get('/public/company').catch(() => ({ data: { company: null } })),
        ]);
        if (prodRes.data?.success) setProducts(prodRes.data.data);
        if (catRes.data?.success) setCategories(catRes.data.categories);
        if (compRes.data?.success && compRes.data.company) {
          setCompany(compRes.data.company);
        }
      } catch (err) {
        console.error('Failed to load public home data', err);
      } finally {
        setLoading(false);
      }
    };
    fetchData();
  }, []);

  const handleSearch = (e: React.FormEvent) => {
    e.preventDefault();
    if (searchQuery.trim()) {
      navigate(`/website/products?search=${encodeURIComponent(searchQuery.trim())}`);
    }
  };

  const handleBrandClick = (brandName: string) => {
    navigate(`/website/products?brand=${encodeURIComponent(brandName)}`);
  };

  const categoryIcons: Record<string, any> = {
    Lubricant: Droplet,
    'Car Care': Sparkles,
    'Bike Care': Gauge,
    'All Filter': Layers,
    'Spare Part': Wrench,
    Other: Tag,
  };

  // Top Authentic Lubricant Brands in Punjab Trade
  const brandList = [
    { name: 'TotalEnergies', sub: 'Quartz & Rubia', color: '#ef4444' },
    { name: 'Shell', sub: 'Helix & Rimula', color: '#eab308' },
    { name: 'ZIC', sub: 'SK Lubricants', color: '#3b82f6' },
    { name: 'Castrol', sub: 'GTX & Magnatec', color: '#10b981' },
    { name: 'Caltex', sub: 'Havoline & Delo', color: '#f97316' },
    { name: 'Mobil', sub: '1 & Delvac', color: '#dc2626' },
    { name: 'Guard', sub: 'Filters & Lubricants', color: '#8b5cf6' },
    { name: 'Kixx', sub: 'GS Caltex Korea', color: '#06b6d4' },
  ];

  // Vehicle Finder Data Specs
  const vehicleGuides = {
    small_car: {
      title: 'Compact & Japanese Kei Petrol Cars (660cc - 1000cc)',
      vehicles: 'Suzuki Alto, WagonR, Cultus, Daihatsu Mira, Move, Toyota Vitz, Kia Picanto',
      recommendedGrade: '0W-20 or 5W-30 Full Synthetic',
      apiRating: 'API SP / SN Plus / ILSAC GF-6',
      drainInterval: '5,000 - 7,000 km',
      desc: 'Modern small-displacement engines rely on low-viscosity full synthetic oil for instant cold-start lubrication, fuel economy, and catalytic converter protection. Overly thick grades drop mileage noticeably.',
      topPicks: ['Total Quartz 9000 0W-20 / 5W-30', 'Shell Helix Ultra 5W-30', 'ZIC X7 / X9 5W-30', 'Guard Genuine Oil Filter'],
      searchTag: '5W-30',
    },
    sedan: {
      title: 'Sedans, Family Cars & Crossovers (1300cc - 1800cc)',
      vehicles: 'Toyota Corolla, Yaris, Honda Civic, City, Changan Alsvin, Suzuki Swift',
      recommendedGrade: '5W-30 or 10W-40 Synthetic Blend',
      apiRating: 'API SP / SN / ACEA A3/B4',
      drainInterval: '4,000 - 6,000 km',
      desc: 'High-speed highway travel and summer heat across Punjab demand high thermal stability oil that resists oxidation, sludge buildup, and viscosity breakdown under load.',
      topPicks: ['Total Quartz 7000 10W-40', 'Shell Helix HX7 10W-40', 'Castrol GTX Magnatec', 'ZIC X7 10W-40'],
      searchTag: '10W-40',
    },
    diesel: {
      title: 'Commercial Diesel Pickups, 4x4s & Vans (Turbo Diesel)',
      vehicles: 'Toyota Hilux, Revo, Isuzu D-Max, Hyundai Shehzore, Hiace, Master, Bedford',
      recommendedGrade: '15W-40 or 20W-50 Heavy-Duty Diesel',
      apiRating: 'API CI-4 / CK-4 / CH-4',
      drainInterval: '3,000 - 5,000 km',
      desc: 'Turbo diesel engines generate heavy soot loads. Our factory-sealed heavy-duty formulations keep soot suspended, prevent valve-train wear, and protect turbocharger bearings.',
      topPicks: ['Total Rubia TIR 7400 15W-40', 'Shell Rimula R4 X 15W-40', 'Caltex Delo 400 15W-40', 'Mobil Delvac Super'],
      searchTag: '15W-40',
    },
    tractor: {
      title: 'Agricultural Tractors, Harvesters & Heavy Machinery',
      vehicles: 'Millat / Massey Ferguson (MF 240, 375, 385), Fiat / Al-Ghazi, New Holland',
      recommendedGrade: '20W-50 Diesel + AW-68 Hydraulic + SAE 90/140 Gear',
      apiRating: 'API CF-4 / CD & ISO VG 68',
      drainInterval: '150 - 250 Operating Hours',
      desc: 'Dusty field conditions and continuous high-torque operation demand zinc-fortified anti-wear additives and genuine dual fuel/oil filtration for maximum tractor uptime.',
      topPicks: ['Shell Rimula R3 20W-50', 'Total Rubia 20W-50', 'Guard Tractor Oil & Fuel Filters', 'Hydraulic Oil AW-68'],
      searchTag: '20W-50',
    },
    bike: {
      title: 'Motorcycles (70cc - 150cc) & Loader Rickshaws',
      vehicles: 'Honda CD70, CG125, Pridor, Yamaha YBR, Suzuki GS150, 3-Wheeler Loaders',
      recommendedGrade: '4T 20W-50 or 10W-40 4-Stroke Oil',
      apiRating: 'JASO MA2 / API SL / SN',
      drainInterval: '1,000 - 1,500 km',
      desc: 'Motorcycles lubricate the engine, wet clutch plates, and gearbox with one sump. Always use JASO MA2 certified 4T motorcycle oil to prevent clutch slippage and overheating.',
      topPicks: ['Total Hi-Perf 4T 20W-50', 'Shell Advance 4T AX5 / Ultra', 'Castrol Activ 4T', 'ZIC M7 4T'],
      searchTag: '4T',
    },
  };

  const activeGuide = vehicleGuides[activeVehicleTab];

  const heroGallery = {
    warehouse: {
      src: '/hero-warehouse.jpg',
      badge: 'Central Wholesale Warehouse',
      title: 'Okara Central Distribution Warehouse',
      caption: 'Climate-organized pallet racking with 100% factory-sealed cartons & original bulk drums.',
    },
    fleet: {
      src: '/hero-fleet.jpg',
      badge: 'Direct Delivery Fleet',
      title: 'Daily Van & Truck Dispatch Fleet',
      caption: 'Dedicated route vehicles serving Okara, Sahiwal, Kasur, Dipalpur & Renala Khurd.',
    },
    pouring: {
      src: '/hero-pouring.jpg',
      badge: 'Engine Protection',
      title: 'Pure Synthetic & Mineral Formulations',
      caption: 'Zero adulteration guarantee — factory barcode & neck-seal verified on every pack.',
    },
  };
  const currentHeroMedia = heroGallery[activeHeroVisual];

  return (
    <div style={{ backgroundColor: '#090d16', color: '#f8fafc' }}>
      
      {/* =========================================================================
          HERO SECTION: International Corporate Petroleum Wholesale Styling
          ========================================================================= */}
      <section className="hero-section" style={{
        background: 'radial-gradient(circle at 18% 20%, rgba(245, 158, 11, 0.14) 0%, rgba(15, 23, 42, 0.98) 45%, #070b14 100%)',
        color: '#ffffff',
        padding: '64px 20px 60px 20px',
        position: 'relative',
        overflow: 'hidden',
        borderBottom: '1px solid rgba(245, 158, 11, 0.25)',
      }}>
        {/* Subtle ambient geometric glow */}
        <div style={{
          position: 'absolute',
          top: '-15%',
          right: '-5%',
          width: '540px',
          height: '540px',
          background: 'radial-gradient(circle, rgba(245, 158, 11, 0.16) 0%, rgba(0,0,0,0) 70%)',
          borderRadius: '50%',
          pointerEvents: 'none'
        }} />

        <div className="hero-grid" style={{ maxWidth: '1280px', margin: '0 auto', display: 'grid', gridTemplateColumns: 'repeat(auto-fit, minmax(min(100%, 280px), 1fr))', gap: '42px', alignItems: 'center' }}>
          <div className="hero-animate-left">
            {/* Live Status Badge with Pulse Radar */}
            <div className="hero-badge shimmer-badge" style={{
              display: 'inline-flex',
              alignItems: 'center',
              gap: '10px',
              border: '1px solid rgba(245, 158, 11, 0.45)',
              color: '#f59e0b',
              padding: '7px 16px',
              borderRadius: '30px',
              fontSize: '0.8rem',
              fontWeight: 800,
              marginBottom: '18px',
              letterSpacing: '0.03em',
              boxShadow: '0 4px 16px rgba(245, 158, 11, 0.15)',
            }}>
              <span className="radar-live-badge" style={{ width: '8px', height: '8px', borderRadius: '50%', backgroundColor: '#22c55e', display: 'inline-block', flexShrink: 0 }} />
              <span>Authorized Wholesale Depot • 54-Stop, Dipalpur Road, Okara</span>
            </div>

            <h1 className="hero-title" style={{ fontSize: '2.75rem', fontWeight: 900, lineHeight: 1.12, margin: '0 0 16px 0', letterSpacing: '-0.025em' }}>
              Genuine Branded Engine Oils{' '}
              <span className="gold-gradient-text">at Wholesale Carton Rates</span>
            </h1>

            <div style={{ fontSize: '0.96rem', color: '#f59e0b', fontWeight: 700, marginBottom: '12px', letterSpacing: '0.01em' }}>
              Serving Workshops, Service Stations & Dealers Across Okara, Sahiwal, Kasur & Dipalpur
            </div>

            <p className="hero-desc" style={{ fontSize: '0.98rem', color: '#cbd5e1', lineHeight: 1.72, margin: '0 0 26px 0', maxWidth: '610px' }}>
              Protect high-performance engines from counterfeit lubricants. <strong>Rafiq Auto &amp; Oil Traders</strong> (Proprietors: <strong>{company.proprietorNames}</strong>) supplies 100% factory-sealed global brands, genuine Guard filters, and daily delivery van dispatch directly to workshops and retailers.
            </p>

            {/* Quick Hero Search Bar */}
            <form onSubmit={handleSearch} className="hero-search-form" style={{ display: 'flex', gap: '8px', maxWidth: '540px', marginBottom: '22px' }}>
              <div style={{ position: 'relative', flex: 1 }}>
                <Search size={18} color="#94a3b8" style={{ position: 'absolute', left: '14px', top: '50%', transform: 'translateY(-50%)' }} />
                <input
                  type="text"
                  placeholder="Search oil grade or brand (e.g. Total 5W-30, Rimula, ZIC, Guard)..."
                  value={searchQuery}
                  onChange={(e) => setSearchQuery(e.target.value)}
                  style={{
                    width: '100%',
                    padding: '13px 14px 13px 44px',
                    borderRadius: '10px',
                    border: '1px solid rgba(245, 158, 11, 0.35)',
                    backgroundColor: 'rgba(15, 23, 42, 0.9)',
                    backdropFilter: 'blur(10px)',
                    color: '#ffffff',
                    fontSize: '0.92rem',
                    outline: 'none',
                    boxSizing: 'border-box'
                  }}
                />
              </div>
              <button
                type="submit"
                className="hero-search-btn"
                style={{
                  backgroundColor: '#d97706',
                  color: '#ffffff',
                  border: 'none',
                  padding: '13px 24px',
                  borderRadius: '10px',
                  fontWeight: 800,
                  fontSize: '0.92rem',
                  cursor: 'pointer',
                  display: 'flex',
                  alignItems: 'center',
                  justifyContent: 'center',
                  gap: '6px',
                  boxShadow: '0 4px 16px rgba(217, 119, 6, 0.45)',
                  transition: 'all 0.2s ease',
                }}
              >
                <Search size={16} /> Search
              </button>
            </form>

            {/* Action Buttons */}
            <div className="hero-cta-buttons" style={{ display: 'flex', gap: '14px', flexWrap: 'wrap', marginBottom: '24px' }}>
              <Link
                to="/website/products"
                style={{
                  background: 'linear-gradient(135deg, #f59e0b 0%, #d97706 100%)',
                  color: '#0f172a',
                  padding: '13px 26px',
                  borderRadius: '10px',
                  fontWeight: 800,
                  fontSize: '0.92rem',
                  textDecoration: 'none',
                  display: 'inline-flex',
                  alignItems: 'center',
                  gap: '8px',
                  boxShadow: '0 6px 20px rgba(245, 158, 11, 0.35)',
                }}
              >
                Browse Product Catalog <ArrowRight size={16} />
              </Link>
              <a
                href={`https://wa.me/92${(company.whatsapp || '03069258573').replace(/[^0-9]/g, '').replace(/^0/, '')}?text=Salam%20Rafiq%20Auto.%20I%20want%20wholesale%20rates%20for%20engine%20oil.`}
                target="_blank"
                rel="noreferrer"
                style={{
                  backgroundColor: 'rgba(255, 255, 255, 0.08)',
                  color: '#ffffff',
                  border: '1px solid rgba(255, 255, 255, 0.22)',
                  backdropFilter: 'blur(10px)',
                  padding: '13px 22px',
                  borderRadius: '10px',
                  fontWeight: 700,
                  fontSize: '0.92rem',
                  textDecoration: 'none',
                  display: 'inline-flex',
                  alignItems: 'center',
                  gap: '8px',
                }}
              >
                <Phone size={15} color="#22c55e" /> Request Wholesale Carton Rates
              </a>
            </div>

            {/* 4 Trade Pillars */}
            <div style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fit, minmax(140px, 1fr))', gap: '10px', paddingTop: '16px', borderTop: '1px solid rgba(255,255,255,0.1)' }}>
              <div style={{ display: 'flex', alignItems: 'center', gap: '7px', fontSize: '0.79rem', color: '#cbd5e1', fontWeight: 600 }}>
                <CheckCircle2 size={15} color="#22c55e" style={{ flexShrink: 0 }} />
                <span>100% Factory Sealed</span>
              </div>
              <div style={{ display: 'flex', alignItems: 'center', gap: '7px', fontSize: '0.79rem', color: '#cbd5e1', fontWeight: 600 }}>
                <CheckCircle2 size={15} color="#22c55e" style={{ flexShrink: 0 }} />
                <span>Daily Van Dispatch</span>
              </div>
              <div style={{ display: 'flex', alignItems: 'center', gap: '7px', fontSize: '0.79rem', color: '#cbd5e1', fontWeight: 600 }}>
                <CheckCircle2 size={15} color="#22c55e" style={{ flexShrink: 0 }} />
                <span>Carton Bulk Margins</span>
              </div>
              <div style={{ display: 'flex', alignItems: 'center', gap: '7px', fontSize: '0.79rem', color: '#cbd5e1', fontWeight: 600 }}>
                <CheckCircle2 size={15} color="#22c55e" style={{ flexShrink: 0 }} />
                <span>Digital Invoice & Ledger</span>
              </div>
            </div>
          </div>

          {/* Right Visual Showcase Card - FULL 16:9 UN-CROPPED DISPLAY + Click-to-Expand */}
          <div className="hero-animate-right hero-glass-showcase" style={{
            position: 'relative',
            borderRadius: '20px',
            overflow: 'hidden',
            border: '1px solid rgba(245, 158, 11, 0.4)',
            backgroundColor: 'rgba(13, 19, 34, 0.96)',
          }}>
            {/* Switchable Depot Visuals Tabs */}
            <div style={{
              display: 'flex',
              justifyContent: 'space-between',
              alignItems: 'center',
              padding: '10px 14px',
              backgroundColor: '#070b14',
              borderBottom: '1px solid rgba(255,255,255,0.08)',
              gap: '8px',
              flexWrap: 'wrap'
            }}>
              <div style={{ display: 'flex', gap: '6px', flexWrap: 'wrap' }}>
                {([
                  { id: 'warehouse', label: 'Warehouse' },
                  { id: 'fleet', label: 'Delivery Fleet' },
                  { id: 'pouring', label: 'Oil Quality' },
                ] as const).map((tab) => (
                  <button
                    key={tab.id}
                    type="button"
                    onClick={() => setActiveHeroVisual(tab.id)}
                    style={{
                      padding: '5px 11px',
                      borderRadius: '9999px',
                      border: '1px solid',
                      borderColor: activeHeroVisual === tab.id ? '#f59e0b' : 'rgba(255,255,255,0.14)',
                      backgroundColor: activeHeroVisual === tab.id ? 'rgba(245, 158, 11, 0.18)' : 'transparent',
                      color: activeHeroVisual === tab.id ? '#fbbf24' : '#94a3b8',
                      fontSize: '0.74rem',
                      fontWeight: 800,
                      cursor: 'pointer',
                      transition: 'all 0.2s ease',
                    }}
                  >
                    {tab.label}
                  </button>
                ))}
              </div>
              <button
                type="button"
                onClick={() => setLightboxImage({
                  src: currentHeroMedia.src,
                  title: currentHeroMedia.title,
                  caption: currentHeroMedia.caption,
                })}
                style={{
                  display: 'inline-flex',
                  alignItems: 'center',
                  gap: '5px',
                  backgroundColor: 'rgba(255,255,255,0.08)',
                  color: '#f8fafc',
                  border: '1px solid rgba(255,255,255,0.15)',
                  borderRadius: '8px',
                  padding: '4px 10px',
                  fontSize: '0.72rem',
                  fontWeight: 700,
                  cursor: 'pointer',
                }}
                title="View Fullscreen Image"
              >
                <Maximize2 size={13} /> Full View
              </button>
            </div>

            {/* Uncropped 16:9 Full Display Container */}
            <div
              className="full-media-frame"
              style={{ cursor: 'pointer' }}
              onClick={() => setLightboxImage({
                src: currentHeroMedia.src,
                title: currentHeroMedia.title,
                caption: currentHeroMedia.caption,
              })}
              title="Click to inspect full resolution image"
            >
              <img
                src={currentHeroMedia.src}
                alt={currentHeroMedia.title}
              />
              <div style={{
                position: 'absolute',
                top: '12px',
                right: '12px',
                backgroundColor: 'rgba(9, 13, 22, 0.88)',
                backdropFilter: 'blur(8px)',
                border: '1px solid rgba(245, 158, 11, 0.5)',
                borderRadius: '20px',
                padding: '4px 12px',
                fontSize: '0.72rem',
                fontWeight: 800,
                color: '#fbbf24',
              }}>
                ★ {currentHeroMedia.badge}
              </div>
            </div>

            <div style={{ padding: '20px 22px' }}>
              <h3 style={{ fontSize: '1.12rem', fontWeight: 900, margin: '0 0 6px 0', color: '#f8fafc', display: 'flex', alignItems: 'center', gap: '8px' }}>
                <Award color="#f59e0b" size={20} /> {currentHeroMedia.title}
              </h3>
              <p style={{ fontSize: '0.82rem', color: '#94a3b8', lineHeight: 1.55, margin: '0 0 16px 0' }}>
                {currentHeroMedia.caption}
              </p>

              <div style={{ display: 'grid', gridTemplateColumns: '1fr 1fr', gap: '10px', marginBottom: '16px' }}>
                <div style={{ backgroundColor: 'rgba(255,255,255,0.04)', border: '1px solid rgba(255,255,255,0.08)', borderRadius: '10px', padding: '10px 12px' }}>
                  <div style={{ fontSize: '0.7rem', color: '#94a3b8', fontWeight: 700, textTransform: 'uppercase' }}>Zero Counterfeits</div>
                  <div style={{ fontSize: '0.84rem', color: '#f8fafc', fontWeight: 800, marginTop: '2px' }}>Authorized Company Stock</div>
                </div>
                <div style={{ backgroundColor: 'rgba(255,255,255,0.04)', border: '1px solid rgba(255,255,255,0.08)', borderRadius: '10px', padding: '10px 12px' }}>
                  <div style={{ fontSize: '0.7rem', color: '#94a3b8', fontWeight: 700, textTransform: 'uppercase' }}>Bulk Packaging</div>
                  <div style={{ fontSize: '0.84rem', color: '#f8fafc', fontWeight: 800, marginTop: '2px' }}>Cartons, Packs & Drums</div>
                </div>
              </div>

              <div style={{ paddingTop: '14px', borderTop: '1px solid rgba(255,255,255,0.1)', display: 'flex', alignItems: 'center', justifyContent: 'space-between', gap: '10px', flexWrap: 'wrap' }}>
                <div>
                  <div style={{ fontSize: '0.72rem', color: '#94a3b8', fontWeight: 600 }}>Direct Sales & Dispatch Desk</div>
                  <div style={{ fontSize: '1.05rem', fontWeight: 900, color: '#f59e0b' }}>{company.whatsapp || '0306-9258573'}</div>
                </div>
                <a
                  href={`tel:${(company.whatsapp || '03069258573').replace(/[^0-9]/g, '')}`}
                  style={{
                    backgroundColor: '#d97706',
                    color: '#fff',
                    padding: '9px 18px',
                    borderRadius: '8px',
                    fontWeight: 800,
                    fontSize: '0.84rem',
                    textDecoration: 'none',
                    display: 'inline-flex',
                    alignItems: 'center',
                    gap: '6px'
                  }}
                >
                  <Phone size={14} /> Call Now
                </a>
              </div>
            </div>
          </div>
        </div>
      </section>


      {/* =========================================================================
          AUTHENTIC BRAND SHOWCASE STRIP
          ========================================================================= */}
      <section style={{ backgroundColor: '#0d131f', padding: '24px 20px', borderBottom: '1px solid rgba(255,255,255,0.06)' }}>
        <div style={{ maxWidth: '1280px', margin: '0 auto' }}>
          <div style={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between', marginBottom: '14px', flexWrap: 'wrap', gap: '10px' }}>
            <span style={{ fontSize: '0.8rem', color: '#94a3b8', fontWeight: 700, textTransform: 'uppercase', letterSpacing: '0.08em' }}>
              ✓ Official Partner Lubricant & Filter Brands
            </span>
            <span style={{ fontSize: '0.75rem', color: '#f59e0b', fontWeight: 700 }}>
              Click any brand to filter live stock
            </span>
          </div>

          <div style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fit, minmax(130px, 1fr))', gap: '12px' }}>
            {brandList.map((b, idx) => (
              <div
                key={idx}
                onClick={() => handleBrandClick(b.name)}
                className="brand-showcase-pill"
                style={{
                  padding: '12px 14px',
                  borderRadius: '10px',
                  textAlign: 'center',
                }}
              >
                <div style={{ fontSize: '0.98rem', fontWeight: 900, color: '#ffffff' }}>
                  {b.name}
                </div>
                <div style={{ fontSize: '0.72rem', color: '#94a3b8', marginTop: '2px' }}>
                  {b.sub}
                </div>
              </div>
            ))}
          </div>
        </div>
      </section>


      {/* =========================================================================
          FULL-DISPLAY OKARA DEPOT & FLEET GALLERY
          ========================================================================= */}
      <section style={{ backgroundColor: '#090d16', padding: '52px 20px 10px 20px' }}>
        <div style={{ maxWidth: '1280px', margin: '0 auto' }}>
          <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'flex-end', marginBottom: '22px', flexWrap: 'wrap', gap: '12px' }}>
            <div>
              <div style={{ fontSize: '0.78rem', fontWeight: 800, color: '#f59e0b', textTransform: 'uppercase', letterSpacing: '0.08em' }}>
                Verified Infrastructure &amp; Operations
              </div>
              <h2 style={{ fontSize: '1.85rem', fontWeight: 900, color: '#ffffff', margin: '4px 0 0 0' }}>
                Inside Our Okara Depot &amp; Fleet Operations
              </h2>
            </div>
            <span style={{ fontSize: '0.8rem', color: '#94a3b8' }}>
              Tap any photo to open full-resolution view
            </span>
          </div>

          <div style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fit, minmax(min(100%, 260px), 1fr))', gap: '20px' }}>
            {Object.entries(heroGallery).map(([key, media]) => (
              <div
                key={key}
                onClick={() => setLightboxImage({ src: media.src, title: media.title, caption: media.caption })}
                className="premium-hover-card-dark"
                style={{
                  backgroundColor: '#0f172a',
                  border: '1px solid rgba(255,255,255,0.1)',
                  borderRadius: '16px',
                  overflow: 'hidden',
                  cursor: 'pointer',
                }}
              >
                <div className="full-media-frame">
                  <img src={media.src} alt={media.title} />
                  <div style={{
                    position: 'absolute',
                    bottom: '10px',
                    right: '10px',
                    backgroundColor: 'rgba(9, 13, 22, 0.85)',
                    color: '#fbbf24',
                    borderRadius: '8px',
                    padding: '4px 8px',
                    fontSize: '0.7rem',
                    fontWeight: 800,
                    display: 'inline-flex',
                    alignItems: 'center',
                    gap: '4px',
                    border: '1px solid rgba(245,158,11,0.35)'
                  }}>
                    <Maximize2 size={11} /> Zoom
                  </div>
                </div>
                <div style={{ padding: '16px 18px' }}>
                  <div style={{ fontSize: '0.72rem', fontWeight: 800, color: '#f59e0b', textTransform: 'uppercase', letterSpacing: '0.05em' }}>
                    {media.badge}
                  </div>
                  <div style={{ fontSize: '1rem', fontWeight: 800, color: '#ffffff', marginTop: '3px' }}>
                    {media.title}
                  </div>
                  <div style={{ fontSize: '0.8rem', color: '#94a3b8', marginTop: '4px', lineHeight: 1.5 }}>
                    {media.caption}
                  </div>
                </div>
              </div>
            ))}
          </div>
        </div>
      </section>


      {/* =========================================================================
          INTERACTIVE ENGINE OIL SELECTOR & LUBRICANT GUIDE
          ========================================================================= */}
      <section style={{ maxWidth: '1280px', margin: '56px auto 40px auto', padding: '0 20px' }}>
        <div style={{
          backgroundColor: '#0f172a',
          borderRadius: '20px',
          border: '1.5px solid rgba(245, 158, 11, 0.3)',
          padding: '32px 24px',
          boxShadow: '0 12px 36px rgba(0,0,0,0.4)',
        }}>
          <div style={{ textAlign: 'center', maxWidth: '780px', margin: '0 auto 28px auto' }}>
            <div style={{ display: 'inline-flex', alignItems: 'center', gap: '6px', backgroundColor: 'rgba(245, 158, 11, 0.15)', color: '#f59e0b', padding: '4px 14px', borderRadius: '20px', fontSize: '0.78rem', fontWeight: 800, marginBottom: '10px' }}>
              <Wrench size={14} /> Technical Lube Recommendation Finder
            </div>
            <h2 style={{ fontSize: '2rem', fontWeight: 900, color: '#ffffff', margin: '0 0 10px 0' }}>
              Match the <span className="gold-gradient-text">Exact Oil Grade</span> for Every Engine
            </h2>
            <p style={{ fontSize: '0.92rem', color: '#94a3b8', lineHeight: 1.6, margin: 0 }}>
              Choosing the right API viscosity grade prevents premature wear, protects turbos, and maximizes fuel efficiency. Select a vehicle category below:
            </p>
          </div>

          {/* Selector Navigation Tabs */}
          <div style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fit, minmax(170px, 1fr))', gap: '10px', marginBottom: '28px' }}>
            {[
              { key: 'small_car', label: 'Small Cars (660-1000cc)', icon: Car },
              { key: 'sedan', label: 'Sedans & Crossovers', icon: Car },
              { key: 'diesel', label: 'Commercial Diesel', icon: Truck },
              { key: 'tractor', label: 'Tractors & Agri', icon: Gauge },
              { key: 'bike', label: 'Motorcycles & 4T', icon: Gauge },
            ].map((tab) => {
              const Icon = tab.icon;
              const isActive = activeVehicleTab === tab.key;
              return (
                <button
                  key={tab.key}
                  type="button"
                  onClick={() => setActiveVehicleTab(tab.key as any)}
                  className={`oil-selector-tab ${isActive ? 'active' : ''}`}
                  style={{
                    padding: '12px 14px',
                    borderRadius: '10px',
                    border: '1px solid',
                    borderColor: isActive ? '#f59e0b' : 'rgba(255,255,255,0.12)',
                    backgroundColor: isActive ? '#d97706' : 'rgba(255,255,255,0.03)',
                    color: isActive ? '#ffffff' : '#cbd5e1',
                    fontSize: '0.84rem',
                    fontWeight: 800,
                    cursor: 'pointer',
                    display: 'flex',
                    alignItems: 'center',
                    justifyContent: 'center',
                    gap: '6px',
                    textAlign: 'center'
                  }}
                >
                  <Icon size={16} />
                  <span>{tab.label}</span>
                </button>
              );
            })}
          </div>

          {/* Active Guide Content Display Card */}
          <div style={{
            backgroundColor: '#090d16',
            borderRadius: '16px',
            border: '1px solid rgba(255,255,255,0.08)',
            padding: 'clamp(16px, 3vw, 24px)',
            display: 'grid',
            gridTemplateColumns: 'repeat(auto-fit, minmax(min(100%, 220px), 1fr))',
            gap: '24px',
            alignItems: 'center'
          }}>
            <div style={{ minWidth: 0 }}>
              <div style={{ color: '#f59e0b', fontSize: '0.8rem', fontWeight: 800, textTransform: 'uppercase', marginBottom: '6px' }}>
                Popular Models: {activeGuide.vehicles}
              </div>
              <h3 style={{ fontSize: '1.4rem', fontWeight: 900, color: '#ffffff', margin: '0 0 12px 0' }}>
                {activeGuide.title}
              </h3>
              <p style={{ fontSize: '0.92rem', color: '#cbd5e1', lineHeight: 1.7, margin: '0 0 20px 0' }}>
                {activeGuide.desc}
              </p>

              <div style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fit, minmax(160px, 1fr))', gap: '12px', marginBottom: '22px' }}>
                <div style={{ backgroundColor: 'rgba(245, 158, 11, 0.1)', border: '1px solid rgba(245, 158, 11, 0.3)', padding: '10px 14px', borderRadius: '8px' }}>
                  <div style={{ fontSize: '0.72rem', color: '#f59e0b', fontWeight: 700 }}>Recommended Grade</div>
                  <div style={{ fontSize: '1.02rem', fontWeight: 900, color: '#ffffff', marginTop: '2px' }}>{activeGuide.recommendedGrade}</div>
                </div>
                <div style={{ backgroundColor: 'rgba(34, 197, 94, 0.1)', border: '1px solid rgba(34, 197, 94, 0.3)', padding: '10px 14px', borderRadius: '8px' }}>
                  <div style={{ fontSize: '0.72rem', color: '#22c55e', fontWeight: 700 }}>Change Interval</div>
                  <div style={{ fontSize: '1.02rem', fontWeight: 900, color: '#ffffff', marginTop: '2px' }}>{activeGuide.drainInterval}</div>
                </div>
              </div>

              <button
                type="button"
                onClick={() => navigate(`/website/products?search=${encodeURIComponent(activeGuide.searchTag)}`)}
                style={{
                  backgroundColor: '#f59e0b',
                  color: '#0f172a',
                  border: 'none',
                  padding: '12px 24px',
                  borderRadius: '10px',
                  fontWeight: 800,
                  fontSize: '0.9rem',
                  cursor: 'pointer',
                  display: 'inline-flex',
                  alignItems: 'center',
                  justifyContent: 'center',
                  flexWrap: 'wrap',
                  maxWidth: '100%',
                  gap: '8px',
                  boxShadow: '0 4px 14px rgba(245, 158, 11, 0.3)'
                }}
              >
                Explore {activeGuide.searchTag} Oils in Stock <ArrowRight size={16} />
              </button>
            </div>

            {/* Top Recommended Picks in Depot */}
            <div style={{ backgroundColor: 'rgba(15, 23, 42, 0.8)', border: '1px solid rgba(255,255,255,0.1)', borderRadius: '14px', padding: '22px' }}>
              <div style={{ fontSize: '0.86rem', fontWeight: 800, color: '#f59e0b', marginBottom: '14px', display: 'flex', alignItems: 'center', gap: '6px' }}>
                <CheckCircle2 size={16} color="#f59e0b" /> Verified In-Stock Recommendations
              </div>
              <div style={{ display: 'flex', flexDirection: 'column', gap: '10px' }}>
                {activeGuide.topPicks.map((pick, pIdx) => (
                  <div
                    key={pIdx}
                    style={{
                      display: 'flex',
                      alignItems: 'center',
                      justifyContent: 'space-between',
                      gap: '8px',
                      backgroundColor: 'rgba(255,255,255,0.03)',
                      padding: '10px 14px',
                      borderRadius: '8px',
                      border: '1px solid rgba(255,255,255,0.06)',
                    }}
                  >
                    <span style={{ fontSize: '0.86rem', fontWeight: 700, color: '#f8fafc' }}>{pick}</span>
                    <span style={{ fontSize: '0.72rem', color: '#22c55e', fontWeight: 800, flexShrink: 0 }}>100% Genuine</span>
                  </div>
                ))}
              </div>
              <div style={{ fontSize: '0.78rem', color: '#94a3b8', marginTop: '14px', textAlign: 'center' }}>
                * Contact our sales desk for exclusive workshop carton wholesale pricing.
              </div>
            </div>
          </div>
        </div>
      </section>


      {/* =========================================================================
          FEATURED PRODUCTS SHOWCASE
          ========================================================================= */}
      <section style={{ backgroundColor: '#ffffff', color: '#0f172a', padding: '65px 20px', borderTop: '1px solid #e2e8f0', borderBottom: '1px solid #e2e8f0' }}>
        <div style={{ maxWidth: '1280px', margin: '0 auto' }}>
          <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'flex-end', marginBottom: '36px', flexWrap: 'wrap', gap: '14px' }}>
            <div>
              <div style={{ color: '#d97706', fontWeight: 800, fontSize: '0.85rem', textTransform: 'uppercase', letterSpacing: '0.06em' }}>
                Certified Oils &amp; Filters Range
              </div>
              <h2 style={{ fontSize: '2.05rem', fontWeight: 900, color: '#0f172a', margin: '4px 0 0 0' }}>
                Featured Lubricants in Stock
              </h2>
            </div>
            <Link
              to="/website/products"
              style={{
                backgroundColor: '#0f172a',
                color: '#ffffff',
                padding: '11px 22px',
                borderRadius: '8px',
                fontWeight: 800,
                fontSize: '0.88rem',
                textDecoration: 'none',
                display: 'inline-flex',
                alignItems: 'center',
                gap: '6px'
              }}
            >
              View All Products <ArrowRight size={15} />
            </Link>
          </div>

          {loading ? (
            <div style={{ textAlign: 'center', padding: '50px', color: '#64748b', fontSize: '1.05rem' }}>
              Loading featured products...
            </div>
          ) : (
            <div style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fill, minmax(265px, 1fr))', gap: '24px' }}>
              {products.map((p) => {
                const cleanSpecs = stripAllInternalTags(p.specifications);
                return (
                <div
                  key={p.id}
                  className="premium-hover-card"
                  style={{
                    backgroundColor: '#ffffff',
                    border: '1px solid #e2e8f0',
                    borderRadius: '14px',
                    overflow: 'hidden',
                    display: 'flex',
                    flexDirection: 'column',
                    minWidth: 0,
                    boxShadow: '0 2px 10px rgba(0,0,0,0.04)',
                  }}
                >
                  {/* Product Image Area */}
                  <div style={{
                    height: '215px',
                    backgroundColor: '#f8fafc',
                    position: 'relative',
                    display: 'flex',
                    alignItems: 'center',
                    justifyContent: 'center',
                    borderBottom: '1px solid #f1f5f9'
                  }}>
                    {p.imageUrl ? (
                      <img
                        src={getMediaUrl(p.imageUrl)}
                        alt={`${p.name} - Wholesale Engine Oil Okara`}
                        onError={(e) => {
                          (e.target as HTMLElement).style.display = 'none';
                        }}
                        style={{ width: '100%', height: '100%', objectFit: 'contain', padding: '14px' }}
                      />
                    ) : (
                      <div style={{ textAlign: 'center', padding: '20px', color: '#94a3b8' }}>
                        <Droplet size={58} color="#d97706" style={{ marginBottom: '8px', opacity: 0.85 }} />
                        <div style={{ fontSize: '0.82rem', fontWeight: 800, color: '#475569' }}>{p.brand}</div>
                        <div style={{ fontSize: '0.72rem', color: '#94a3b8' }}>Certified Lubricant</div>
                      </div>
                    )}

                    {/* Stock Status Badge */}
                    <div style={{
                      position: 'absolute',
                      top: '10px',
                      right: '10px',
                      zIndex: 2,
                      backgroundColor: p.inStock ? '#16a34a' : '#ef4444',
                      color: '#ffffff',
                      fontSize: '0.7rem',
                      fontWeight: 800,
                      padding: '4px 10px',
                      borderRadius: '14px',
                      boxShadow: '0 2px 8px rgba(0,0,0,0.22)',
                    }}>
                      {p.inStock ? '● In Stock' : 'Out of Stock'}
                    </div>

                    <div style={{
                      position: 'absolute',
                      top: '10px',
                      left: '10px',
                      zIndex: 2,
                      backgroundColor: 'rgba(15, 23, 42, 0.9)',
                      color: '#f8fafc',
                      fontSize: '0.7rem',
                      fontWeight: 800,
                      padding: '4px 10px',
                      borderRadius: '6px',
                      boxShadow: '0 2px 6px rgba(0,0,0,0.2)',
                    }}>
                      {p.category}
                    </div>
                  </div>

                  {/* Product Details Content */}
                  <div style={{ padding: '20px', flex: 1, display: 'flex', flexDirection: 'column', minWidth: 0 }}>
                    <div style={{ fontSize: '0.78rem', color: '#64748b', fontWeight: 700, textTransform: 'uppercase', letterSpacing: '0.04em' }}>
                      {p.brand} • SKU: {p.sku}
                    </div>

                    <h3 style={{ fontSize: '1.08rem', fontWeight: 900, color: '#0f172a', margin: '6px 0 10px 0', lineHeight: 1.35, overflowWrap: 'anywhere' }}>
                      {p.name}
                    </h3>

                    {cleanSpecs && (
                      <div style={{ fontSize: '0.8rem', color: '#475569', marginBottom: '14px', backgroundColor: '#f8fafc', padding: '8px 12px', borderRadius: '6px', border: '1px solid #f1f5f9', lineHeight: 1.5, overflowWrap: 'anywhere' }}>
                        {cleanSpecs}
                      </div>
                    )}

                    <div style={{ marginTop: 'auto', paddingTop: '14px', borderTop: '1px solid #f1f5f9' }}>
                      <div style={{ display: 'flex', alignItems: 'baseline', justifyContent: 'space-between', marginBottom: '4px', gap: '6px', flexWrap: 'wrap' }}>
                        <div style={{ fontSize: '1.22rem', fontWeight: 900, color: '#15803d' }}>
                          Rs. {Number(p.publicPrice || 0).toLocaleString()}
                          <span style={{ fontSize: '0.72rem', color: '#64748b', fontWeight: 600, marginLeft: '4px' }}>/ {p.unitSymbol || p.unit || 'Pc'}</span>
                        </div>
                        <span style={{ fontSize: '0.7rem', color: '#b45309', fontWeight: 800, backgroundColor: '#fef3c7', padding: '2px 7px', borderRadius: '4px' }}>
                          Carton Wholesale Available
                        </span>
                      </div>

                      {p.primaryUnit && p.conversionFactor > 1 && (
                        <div style={{ fontSize: '0.74rem', color: '#64748b', marginBottom: '12px', fontWeight: 600 }}>
                          📦 1 {p.primaryUnit} = {p.conversionFactor} {p.unitSymbol}
                        </div>
                      )}

                      <div style={{ display: 'grid', gridTemplateColumns: '1fr 1fr auto', gap: '8px', marginTop: '10px' }}>
                        <button
                          type="button"
                          onClick={() => setSelectedProductForOrder(p)}
                          style={{
                            backgroundColor: '#0f172a',
                            color: '#ffffff',
                            border: 'none',
                            padding: '9px 10px',
                            borderRadius: '8px',
                            fontSize: '0.8rem',
                            fontWeight: 800,
                            cursor: 'pointer',
                            display: 'flex',
                            alignItems: 'center',
                            justifyContent: 'center',
                            gap: '4px',
                            transition: 'all 0.2s',
                          }}
                          title="Instant 1-Click Order"
                        >
                          ⚡ Order Now
                        </button>
                        <button
                          type="button"
                          onClick={() => addToCart(p, 1)}
                          style={{
                            backgroundColor: '#d97706',
                            color: '#ffffff',
                            border: 'none',
                            padding: '9px 10px',
                            borderRadius: '8px',
                            fontSize: '0.8rem',
                            fontWeight: 800,
                            cursor: 'pointer',
                            display: 'flex',
                            alignItems: 'center',
                            justifyContent: 'center',
                            gap: '4px',
                            boxShadow: '0 2px 8px rgba(217,119,6,0.3)',
                            transition: 'all 0.2s',
                          }}
                          title="Add to Cart"
                        >
                          <ShoppingBag size={14} /> + Cart
                        </button>
                        <Link
                          to={`/website/products/${p.id}`}
                          style={{
                            backgroundColor: '#f1f5f9',
                            color: '#334155',
                            border: '1px solid #cbd5e1',
                            padding: '8px 10px',
                            borderRadius: '8px',
                            fontSize: '0.78rem',
                            fontWeight: 700,
                            textDecoration: 'none',
                            display: 'flex',
                            alignItems: 'center',
                            justifyContent: 'center'
                          }}
                        >
                          Details
                        </Link>
                      </div>
                    </div>
                  </div>
                </div>
              );
              })}
            </div>
          )}

          {selectedProductForOrder && (
            <OnlineOrderModal
              product={selectedProductForOrder}
              onClose={() => setSelectedProductForOrder(null)}
            />
          )}
        </div>
      </section>


      {/* =========================================================================
          LOGISTICS & DELIVERY VAN SERVICE (FULL-DISPLAY FLEET IMAGE)
          ========================================================================= */}
      <section style={{ maxWidth: '1280px', margin: '60px auto', padding: '0 20px' }}>
        <div style={{
          background: 'linear-gradient(135deg, #090d16 0%, #1e293b 100%)',
          borderRadius: '24px',
          overflow: 'hidden',
          display: 'grid',
          gridTemplateColumns: 'repeat(auto-fit, minmax(min(100%, 280px), 1fr))',
          alignItems: 'center',
          boxShadow: '0 16px 40px rgba(0,0,0,0.5)',
          border: '1px solid rgba(245, 158, 11, 0.3)',
        }}>
          <div style={{ padding: '40px 32px' }}>
            <div style={{
              display: 'inline-flex',
              alignItems: 'center',
              gap: '6px',
              backgroundColor: 'rgba(56, 189, 248, 0.15)',
              border: '1px solid #0284c7',
              color: '#38bdf8',
              padding: '5px 14px',
              borderRadius: '20px',
              fontSize: '0.8rem',
              fontWeight: 800,
              marginBottom: '16px',
            }}>
              <Truck size={15} /> Daily Regional Supply Vans
            </div>
            <h2 style={{ fontSize: '2rem', fontWeight: 900, color: '#ffffff', margin: '0 0 16px 0', lineHeight: 1.25 }}>
              Scheduled Van Routes Across Okara, Sahiwal, Kasur &amp; Dipalpur
            </h2>
            <p style={{ fontSize: '0.96rem', color: '#94a3b8', lineHeight: 1.75, margin: '0 0 24px 0' }}>
              Our logistics fleet delivers daily to auto workshops, service stations, and spare-parts retailers. Order by phone or WhatsApp and receive factory-sealed cartons directly at your doorstep at wholesale rates.
            </p>
            <div style={{ display: 'grid', gridTemplateColumns: '1fr 1fr', gap: '14px', marginBottom: '28px' }}>
              <div style={{ backgroundColor: 'rgba(255,255,255,0.04)', padding: '14px 16px', borderRadius: '12px', border: '1px solid rgba(255,255,255,0.08)' }}>
                <div style={{ color: '#f59e0b', fontWeight: 900, fontSize: '1.15rem' }}>Fixed Weekly Schedule</div>
                <div style={{ color: '#94a3b8', fontSize: '0.8rem', marginTop: '2px' }}>Dedicated dispatch days per zone</div>
              </div>
              <div style={{ backgroundColor: 'rgba(255,255,255,0.04)', padding: '14px 16px', borderRadius: '12px', border: '1px solid rgba(255,255,255,0.08)' }}>
                <div style={{ color: '#22c55e', fontWeight: 900, fontSize: '1.15rem' }}>100% Damage-Free</div>
                <div style={{ color: '#94a3b8', fontSize: '0.8rem', marginTop: '2px' }}>Sealed transit &amp; claim protection</div>
              </div>
            </div>
            <a
              href={`https://wa.me/92${(company.whatsapp || '03069258573').replace(/[^0-9]/g, '').replace(/^0/, '')}?text=Salam%20Rafiq%20Auto.%20Please%20share%20delivery%20van%20schedule%20for%20my%20area.`}
              target="_blank"
              rel="noreferrer"
              style={{
                backgroundColor: '#d97706',
                color: '#ffffff',
                padding: '13px 26px',
                borderRadius: '10px',
                fontWeight: 800,
                fontSize: '0.9rem',
                textDecoration: 'none',
                display: 'inline-flex',
                alignItems: 'center',
                gap: '8px',
                boxShadow: '0 4px 16px rgba(217, 119, 6, 0.4)',
              }}
            >
              Check Your Route Schedule <ArrowRight size={16} />
            </a>
          </div>
          <div
            className="full-media-frame"
            style={{ borderRadius: '14px', margin: '16px', cursor: 'pointer', border: '1px solid rgba(255,255,255,0.12)' }}
            onClick={() => setLightboxImage({ src: '/hero-fleet.jpg', title: heroGallery.fleet.title, caption: heroGallery.fleet.caption })}
          >
            <img
              src="/hero-fleet.jpg"
              alt="Rafiq Auto & Oil Traders Van Supply Fleet"
            />
          </div>
        </div>
      </section>


      {/* =========================================================================
          WORKSHOP & FLEET BENEFIT BANNER
          ========================================================================= */}
      <section style={{ backgroundColor: '#fef3c7', color: '#78350f', borderTop: '1px solid #fde68a', borderBottom: '1px solid #fde68a', padding: '55px 20px' }}>
        <div style={{ maxWidth: '1000px', margin: '0 auto', textAlign: 'center' }}>
          <h2 style={{ fontSize: '2.05rem', fontWeight: 900, color: '#78350f', margin: '0 0 14px 0' }}>
            Own an Auto Workshop, Lubricant Shop, or Transport Fleet?
          </h2>
          <p style={{ fontSize: '1.02rem', color: '#92400e', lineHeight: 1.7, margin: '0 0 26px 0', maxWidth: '820px', marginLeft: 'auto', marginRight: 'auto' }}>
            Partner with Rafiq Auto &amp; Oil Traders for priority carton wholesale rates, transparent digital credit ledger accounts, itemized GST/POS receipts, and guaranteed van supply.
          </p>
          <div style={{ display: 'flex', gap: '14px', justifyContent: 'center', flexWrap: 'wrap' }}>
            <a
              href={`https://wa.me/92${(company.whatsapp || '03069258573').replace(/[^0-9]/g, '').replace(/^0/, '')}?text=Salam%20Rafiq%20Auto.%20I%20want%20wholesale%20rates%20for%20engine%20oil.`}
              target="_blank"
              rel="noreferrer"
              style={{
                backgroundColor: '#16a34a',
                color: '#ffffff',
                padding: '13px 28px',
                borderRadius: '10px',
                fontWeight: 800,
                fontSize: '0.94rem',
                textDecoration: 'none',
                display: 'inline-flex',
                alignItems: 'center',
                gap: '8px',
                boxShadow: '0 4px 14px rgba(22,163,74,0.3)'
              }}
            >
              💬 Request Wholesale Price List on WhatsApp
            </a>
            <Link
              to="/website/contact"
              style={{
                backgroundColor: '#0f172a',
                color: '#ffffff',
                padding: '13px 28px',
                borderRadius: '10px',
                fontWeight: 800,
                fontSize: '0.94rem',
                textDecoration: 'none',
                display: 'inline-flex',
                alignItems: 'center',
                gap: '8px',
              }}
            >
              Visit Okara Depot / Contact Us
            </Link>
          </div>
        </div>
      </section>


      {/* =========================================================================
          ANIMATED FREQUENTLY ASKED QUESTIONS
          ========================================================================= */}
      <section style={{ backgroundColor: '#090d16', padding: '70px 20px', borderBottom: '1px solid rgba(255,255,255,0.08)' }}>
        <div style={{ maxWidth: '920px', margin: '0 auto' }}>
          <div style={{ textAlign: 'center', marginBottom: '44px' }}>
            <div style={{ color: '#f59e0b', fontWeight: 800, fontSize: '0.85rem', textTransform: 'uppercase', letterSpacing: '0.06em' }}>
              Frequently Asked Questions
            </div>
            <h2 style={{ fontSize: '2.2rem', fontWeight: 900, color: '#ffffff', margin: '6px 0 0 0' }}>
              Wholesale &amp; Product Authenticity Answers
            </h2>
            <p style={{ color: '#94a3b8', fontSize: '0.95rem', margin: '8px auto 0 auto' }}>
              Quick guidance for workshop owners, fleet managers, and walk-in vehicle owners
            </p>
          </div>

          <div style={{ display: 'flex', flexDirection: 'column', gap: '14px' }}>
            <details className="animated-faq" style={{ backgroundColor: '#0f172a', border: '1px solid rgba(255,255,255,0.1)', borderRadius: '14px', padding: '20px 24px', cursor: 'pointer' }}>
              <summary style={{ fontWeight: 800, color: '#ffffff', fontSize: '1.02rem', outline: 'none', display: 'flex', justifyContent: 'space-between', alignItems: 'center', gap: '10px' }}>
                <span>Are all engine oils 100% original and factory sealed?</span>
                <ChevronDown size={20} color="#f59e0b" className="faq-chevron" style={{ flexShrink: 0 }} />
              </summary>
              <div style={{ color: '#cbd5e1', fontSize: '0.92rem', lineHeight: 1.75, margin: '14px 0 0 0', borderTop: '1px solid rgba(255,255,255,0.08)', paddingTop: '14px' }}>
                Yes, 100% genuine and verifiable. Every lubricant at Rafiq Auto &amp; Oil Traders is sourced directly through authorized national channels with intact factory seals, batch codes, and barcode verification.
              </div>
            </details>

            <details className="animated-faq" style={{ backgroundColor: '#0f172a', border: '1px solid rgba(255,255,255,0.1)', borderRadius: '14px', padding: '20px 24px', cursor: 'pointer' }}>
              <summary style={{ fontWeight: 800, color: '#ffffff', fontSize: '1.02rem', outline: 'none', display: 'flex', justifyContent: 'space-between', alignItems: 'center', gap: '10px' }}>
                <span>What are the depot hours? Are you open on Fridays?</span>
                <ChevronDown size={20} color="#f59e0b" className="faq-chevron" style={{ flexShrink: 0 }} />
              </summary>
              <div style={{ color: '#cbd5e1', fontSize: '0.92rem', lineHeight: 1.75, margin: '14px 0 0 0', borderTop: '1px solid rgba(255,255,255,0.08)', paddingTop: '14px' }}>
                Our central Okara depot operates <strong>24/7 (7 days a week)</strong> including Fridays, with round-the-clock counter sales, wholesale carton loading, and WhatsApp order scheduling.
              </div>
            </details>

            <details className="animated-faq" style={{ backgroundColor: '#0f172a', border: '1px solid rgba(255,255,255,0.1)', borderRadius: '14px', padding: '20px 24px', cursor: 'pointer' }}>
              <summary style={{ fontWeight: 800, color: '#ffffff', fontSize: '1.02rem', outline: 'none', display: 'flex', justifyContent: 'space-between', alignItems: 'center', gap: '10px' }}>
                <span>Which cities and routes do your delivery vans cover?</span>
                <ChevronDown size={20} color="#f59e0b" className="faq-chevron" style={{ flexShrink: 0 }} />
              </summary>
              <div style={{ color: '#cbd5e1', fontSize: '0.92rem', lineHeight: 1.75, margin: '14px 0 0 0', borderTop: '1px solid rgba(255,255,255,0.08)', paddingTop: '14px' }}>
                Our supply vans operate regularly across <strong>Okara City, Dipalpur Road, Bypass, Renala Khurd, Sahiwal, Chichawatni, Kasur, Chunian, and Pattoki</strong> trade hubs. Call <strong>0306-9258573</strong> for your exact route day.
              </div>
            </details>

            <details className="animated-faq" style={{ backgroundColor: '#0f172a', border: '1px solid rgba(255,255,255,0.1)', borderRadius: '14px', padding: '20px 24px', cursor: 'pointer' }}>
              <summary style={{ fontWeight: 800, color: '#ffffff', fontSize: '1.02rem', outline: 'none', display: 'flex', justifyContent: 'space-between', alignItems: 'center', gap: '10px' }}>
                <span>Can retail customers buy single bottles, or do you only sell full cartons?</span>
                <ChevronDown size={20} color="#f59e0b" className="faq-chevron" style={{ flexShrink: 0 }} />
              </summary>
              <div style={{ color: '#cbd5e1', fontSize: '0.92rem', lineHeight: 1.75, margin: '14px 0 0 0', borderTop: '1px solid rgba(255,255,255,0.08)', paddingTop: '14px' }}>
                We welcome both walk-in motorists needing individual bottles at counter rates and registered workshops or retailers ordering full cartons and bulk drums at tiered wholesale discounts.
              </div>
            </details>

            <details className="animated-faq" style={{ backgroundColor: '#0f172a', border: '1px solid rgba(255,255,255,0.1)', borderRadius: '14px', padding: '20px 24px', cursor: 'pointer' }}>
              <summary style={{ fontWeight: 800, color: '#ffffff', fontSize: '1.02rem', outline: 'none', display: 'flex', justifyContent: 'space-between', alignItems: 'center', gap: '10px' }}>
                <span>How can a workshop register for a Digital Credit Ledger (Khata)?</span>
                <ChevronDown size={20} color="#f59e0b" className="faq-chevron" style={{ flexShrink: 0 }} />
              </summary>
              <div style={{ color: '#cbd5e1', fontSize: '0.92rem', lineHeight: 1.75, margin: '14px 0 0 0', borderTop: '1px solid rgba(255,255,255,0.08)', paddingTop: '14px' }}>
                Visit our Okara depot or speak with your regional van salesman to register your workshop. Every invoice, partial payment, and running balance is tracked transparently in our computerized POS with printed receipts.
              </div>
            </details>
          </div>
        </div>
      </section>


      {/* =========================================================================
          EMBEDDED DEPOT LOCATION & CONTACT DETAILS
          ========================================================================= */}
      <section style={{ backgroundColor: '#0d111c', padding: '65px 20px', borderBottom: '1px solid rgba(255,255,255,0.08)' }}>
        <div style={{ maxWidth: '1280px', margin: '0 auto' }}>
          <div style={{ textAlign: 'center', marginBottom: '38px' }}>
            <div style={{ color: '#f59e0b', fontWeight: 800, fontSize: '0.85rem', textTransform: 'uppercase', letterSpacing: '0.06em' }}>
              Okara Central Depot &amp; Sales Counter
            </div>
            <h2 style={{ fontSize: '2.05rem', fontWeight: 900, color: '#ffffff', margin: '6px 0 0 0' }}>
              Location &amp; Direct Contact Channels
            </h2>
          </div>

          <div style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fit, minmax(280px, 1fr))', gap: '22px' }}>
            <div style={{ backgroundColor: '#131927', border: '1px solid rgba(255,255,255,0.08)', borderRadius: '16px', padding: '28px' }}>
              <div style={{ width: '48px', height: '48px', borderRadius: '12px', backgroundColor: 'rgba(245, 158, 11, 0.15)', color: '#f59e0b', display: 'flex', alignItems: 'center', justifyContent: 'center', marginBottom: '16px' }}>
                <MapPin size={24} />
              </div>
              <h3 style={{ fontSize: '1.15rem', fontWeight: 800, color: '#ffffff', margin: '0 0 8px 0' }}>
                Central Depot Address
              </h3>
              <p style={{ color: '#cbd5e1', fontSize: '0.92rem', lineHeight: 1.6, margin: 0 }}>
                {company.address}
              </p>
              <div style={{ color: '#f59e0b', fontSize: '0.82rem', fontWeight: 800, marginTop: '8px' }}>
                Distribution Zones: {company.operationalAreas}
              </div>
            </div>

            <div style={{ backgroundColor: '#131927', border: '1px solid rgba(255,255,255,0.08)', borderRadius: '16px', padding: '28px' }}>
              <div style={{ width: '48px', height: '48px', borderRadius: '12px', backgroundColor: 'rgba(59, 130, 246, 0.15)', color: '#3b82f6', display: 'flex', alignItems: 'center', justifyContent: 'center', marginBottom: '16px' }}>
                <Phone size={24} />
              </div>
              <h3 style={{ fontSize: '1.15rem', fontWeight: 800, color: '#ffffff', margin: '0 0 8px 0' }}>
                Direct Hotlines
              </h3>
              <div style={{ display: 'flex', flexDirection: 'column', gap: '4px', fontSize: '0.92rem' }}>
                <div style={{ color: '#ffffff', fontWeight: 800 }}>{company.phone}</div>
                <div style={{ color: '#94a3b8', fontSize: '0.82rem' }}>Proprietors: {company.proprietorNames}</div>
                <div style={{ display: 'inline-flex', alignItems: 'center', gap: '6px', color: '#22c55e', fontWeight: 800, fontSize: '0.86rem', marginTop: '4px' }}>
                  <span>🟢 Open 24/7 (All Days Including Friday)</span>
                </div>
              </div>
            </div>

            <div style={{ backgroundColor: '#131927', border: '1px solid rgba(255, 255, 255, 0.08)', borderRadius: '16px', padding: '28px', display: 'flex', flexDirection: 'column', justifyContent: 'space-between' }}>
              <div>
                <div style={{ width: '48px', height: '48px', borderRadius: '12px', backgroundColor: 'rgba(34, 197, 94, 0.15)', color: '#22c55e', display: 'flex', alignItems: 'center', justifyContent: 'center', marginBottom: '16px' }}>
                  <Send size={24} />
                </div>
                <h3 style={{ fontSize: '1.15rem', fontWeight: 800, color: '#ffffff', margin: '0 0 8px 0' }}>
                  Instant WhatsApp Booking
                </h3>
                <p style={{ color: '#94a3b8', fontSize: '0.88rem', lineHeight: 1.6, margin: '0 0 16px 0' }}>
                  Message our sales coordinator directly for live carton rate sheets and van dispatch timings.
                </p>
              </div>
              <a
                href={`https://wa.me/92${(company.whatsapp || '03069258573').replace(/[^0-9]/g, '').replace(/^0/, '')}?text=Salam%20Rafiq%20Auto.%20I%20want%20to%20order%20engine%20oil.`}
                target="_blank"
                rel="noreferrer"
                className="wa-floating-btn"
                style={{
                  display: 'inline-flex',
                  alignItems: 'center',
                  justifyContent: 'center',
                  gap: '8px',
                  padding: '11px 20px',
                  borderRadius: '10px',
                  fontSize: '0.88rem',
                  fontWeight: 800,
                  textDecoration: 'none',
                  backgroundColor: '#16a34a',
                  color: '#ffffff',
                  width: 'fit-content'
                }}
              >
                <span>Message on WhatsApp</span>
                <ArrowRight size={16} />
              </a>
            </div>
          </div>
        </div>
      </section>

      {/* Fullscreen Image Lightbox Modal */}
      {lightboxImage && (
        <div
          onClick={() => setLightboxImage(null)}
          style={{
            position: 'fixed',
            inset: 0,
            backgroundColor: 'rgba(3, 7, 18, 0.92)',
            backdropFilter: 'blur(8px)',
            zIndex: 99999,
            display: 'flex',
            alignItems: 'center',
            justifyContent: 'center',
            padding: '20px',
          }}
        >
          <div
            onClick={(e) => e.stopPropagation()}
            style={{
              maxWidth: '1080px',
              width: '100%',
              backgroundColor: '#0f172a',
              borderRadius: '18px',
              border: '1px solid rgba(245, 158, 11, 0.4)',
              overflow: 'hidden',
              boxShadow: '0 25px 60px rgba(0,0,0,0.8)',
            }}
          >
            <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', padding: '14px 20px', borderBottom: '1px solid rgba(255,255,255,0.1)' }}>
              <div>
                <div style={{ fontWeight: 900, color: '#ffffff', fontSize: '1.02rem' }}>{lightboxImage.title}</div>
                <div style={{ fontSize: '0.8rem', color: '#94a3b8' }}>{lightboxImage.caption}</div>
              </div>
              <button
                type="button"
                onClick={() => setLightboxImage(null)}
                style={{
                  backgroundColor: 'rgba(255,255,255,0.1)',
                  border: 'none',
                  color: '#ffffff',
                  width: '36px',
                  height: '36px',
                  borderRadius: '8px',
                  cursor: 'pointer',
                  display: 'flex',
                  alignItems: 'center',
                  justifyContent: 'center',
                }}
              >
                <X size={20} />
              </button>
            </div>
            <div style={{ backgroundColor: '#030712', display: 'flex', alignItems: 'center', justifyContent: 'center', maxHeight: '78vh' }}>
              <img
                src={lightboxImage.src}
                alt={lightboxImage.title}
                style={{ width: '100%', maxHeight: '78vh', objectFit: 'contain', display: 'block' }}
              />
            </div>
          </div>
        </div>
      )}

    </div>
  );
};
