import React, { useState, useEffect } from 'react';
import { Link } from 'react-router-dom';
import api from '../../services/api';
import {
  ShieldCheck,
  Truck,
  Building2,
  Award,
  Users,
  MapPin,
  CheckCircle2,
  Phone,
  ChevronRight,
  ArrowRight,
  Clock,
  Sparkles,
  FileText
} from 'lucide-react';

export const AboutPage: React.FC = () => {
  const [company, setCompany] = useState<any>({
    address: '54-Stop Near MCB Bank, Dipalpur Road, Okara',
    proprietorNames: 'M. Shafiq & Haji Muhammad Rafiq',
    operationalAreas: 'Okara, Sahiwal, Kasur',
    email: 'rafiqtreders003@gmail.com',
    phone: '0306-9258573 / 0327-7497457',
    whatsapp: '0306-9258573',
  });

  useEffect(() => {
    api.get('/public/company')
      .then(res => {
        if (res.data?.success && res.data.company) {
          setCompany(res.data.company);
        }
      })
      .catch(() => {});
  }, []);

  return (
    <div style={{ maxWidth: '1280px', margin: '0 auto', padding: '36px 20px' }}>
      {/* Breadcrumb Header */}
      <div style={{ marginBottom: '28px' }}>
        <div style={{ display: 'flex', alignItems: 'center', gap: '8px', fontSize: '0.85rem', color: '#64748b', marginBottom: '8px' }}>
          <Link to="/website" style={{ color: '#64748b', textDecoration: 'none' }}>Home</Link>
          <ChevronRight size={14} />
          <span style={{ color: '#0f172a', fontWeight: 600 }}>About Us</span>
        </div>
        <h1 style={{ fontSize: '2.35rem', fontWeight: 900, color: '#0f172a', margin: 0, letterSpacing: '-0.02em' }}>
          About Rafiq Auto & Oil Traders
        </h1>
        <div style={{ fontSize: '1.02rem', color: '#d97706', fontWeight: 800, marginTop: '4px' }}>
          Authorized Wholesale Lubricants Hub — 54-Stop, Near MCB Bank, Dipalpur Road, Okara
        </div>
      </div>

      {/* Hero Story Banner */}
      <div style={{
        backgroundColor: '#ffffff',
        border: '1px solid #e2e8f0',
        borderRadius: '20px',
        padding: '32px',
        boxShadow: '0 4px 20px rgba(0,0,0,0.04)',
        marginBottom: '40px',
        display: 'grid',
        gridTemplateColumns: 'repeat(auto-fit, minmax(min(100%, 280px), 1fr))',
        gap: '36px',
        alignItems: 'center',
      }}>
        <div>
          <div style={{ display: 'inline-flex', alignItems: 'center', gap: '6px', backgroundColor: '#fef3c7', color: '#b45309', padding: '4px 12px', borderRadius: '16px', fontSize: '0.8rem', fontWeight: 800, marginBottom: '14px' }}>
            <Award size={15} /> Over 20 Years of Integrity & Genuine Supply
          </div>
          <h2 style={{ fontSize: '1.75rem', fontWeight: 900, color: '#0f172a', margin: '0 0 16px 0', lineHeight: 1.3 }}>
            100% Authentic Lubricants & Wholesale Supply Across Okara & Central Punjab
          </h2>
          <p style={{ fontSize: '0.96rem', color: '#475569', lineHeight: 1.75, margin: '0 0 16px 0' }}>
            <strong>Rafiq Auto & Oil Traders</strong> (Proprietors: <strong>{company.proprietorNames}</strong>) is a premier authorized wholesale distribution center serving workshops, transport fleets, service stations, and agricultural dealers across Punjab.
          </p>
          <p style={{ fontSize: '0.96rem', color: '#475569', lineHeight: 1.75, margin: '0 0 24px 0' }}>
            Counterfeit and recycled oils silently destroy modern engines and ruin workshop reputations. Our founding principle remains unchanged: <em>&ldquo;Fair wholesale margins, with strictly 100% factory-sealed, company-certified stock.&rdquo;</em>
          </p>

          <div style={{ display: 'flex', gap: '14px', flexWrap: 'wrap' }}>
            <Link
              to="/website/products"
              style={{
                backgroundColor: '#d97706',
                color: '#ffffff',
                padding: '12px 24px',
                borderRadius: '8px',
                fontWeight: 800,
                fontSize: '0.9rem',
                textDecoration: 'none',
                boxShadow: '0 4px 12px rgba(217, 119, 6, 0.3)',
              }}
            >
              Explore Products
            </Link>
            <a
              href={`https://wa.me/92${(company.whatsapp || '03069258573').replace(/[^0-9]/g, '').replace(/^0/, '')}?text=Salam%20Rafiq%20Auto.%20I%20want%20to%20connect%20regarding%20wholesale%20orders.`}
              target="_blank"
              rel="noreferrer"
              style={{
                backgroundColor: '#0f172a',
                color: '#ffffff',
                padding: '12px 24px',
                borderRadius: '8px',
                fontWeight: 800,
                fontSize: '0.9rem',
                textDecoration: 'none',
              }}
            >
              WhatsApp Wholesale Desk
            </a>
          </div>
        </div>

        {/* Highlight Stats Card with Full-Display Warehouse Image */}
        <div className="hero-glass-showcase" style={{
          backgroundColor: '#0b101d',
          color: '#ffffff',
          borderRadius: '18px',
          overflow: 'hidden',
          border: '1px solid rgba(245, 158, 11, 0.35)',
        }}>
          <div className="full-media-frame">
            <img src="/hero-warehouse.jpg" alt="Rafiq Auto & Oil Traders Central Okara Warehouse" />
          </div>
          <div style={{ padding: '26px' }}>
            <h3 style={{ fontSize: '1.15rem', fontWeight: 900, color: '#f59e0b', margin: '0 0 18px 0', display: 'flex', alignItems: 'center', gap: '8px' }}>
              <Award size={20} color="#f59e0b" /> Depot Key Highlights
            </h3>

            <div style={{ display: 'grid', gridTemplateColumns: '1fr 1fr', gap: '18px' }}>
              <div style={{ borderBottom: '1px solid rgba(255,255,255,0.1)', paddingBottom: '12px' }}>
                <div style={{ fontSize: '2rem', fontWeight: 900, color: '#38bdf8' }}>100%</div>
                <div style={{ fontSize: '0.82rem', color: '#cbd5e1', marginTop: '2px', fontWeight: 700 }}>Original Company Brands</div>
              </div>

              <div style={{ borderBottom: '1px solid rgba(255,255,255,0.1)', paddingBottom: '12px' }}>
                <div style={{ fontSize: '2rem', fontWeight: 900, color: '#22c55e' }}>20+</div>
                <div style={{ fontSize: '0.82rem', color: '#cbd5e1', marginTop: '2px', fontWeight: 700 }}>Years Industry Heritage</div>
              </div>

              <div>
                <div style={{ fontSize: '2rem', fontWeight: 900, color: '#f59e0b' }}>Daily</div>
                <div style={{ fontSize: '0.82rem', color: '#cbd5e1', marginTop: '2px', fontWeight: 700 }}>Scheduled Van Dispatch</div>
              </div>

              <div>
                <div style={{ fontSize: '2rem', fontWeight: 900, color: '#a855f7' }}>500+</div>
                <div style={{ fontSize: '0.82rem', color: '#cbd5e1', marginTop: '2px', fontWeight: 700 }}>Workshops & Trade Partners</div>
              </div>
            </div>
          </div>
        </div>
      </div>

      {/* Core Values Section */}
      <div style={{ marginBottom: '40px' }}>
        <h2 style={{ fontSize: '1.7rem', fontWeight: 900, color: '#0f172a', marginBottom: '24px' }}>
          Our 3 Core Business Commitments
        </h2>

        <div style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fit, minmax(280px, 1fr))', gap: '24px' }}>
          <div className="premium-hover-card" style={{ backgroundColor: '#ffffff', border: '1px solid #e2e8f0', borderRadius: '14px', padding: '26px', boxShadow: '0 2px 10px rgba(0,0,0,0.04)' }}>
            <div style={{ width: '50px', height: '50px', borderRadius: '12px', backgroundColor: '#fef3c7', color: '#d97706', display: 'flex', alignItems: 'center', justifyContent: 'center', marginBottom: '16px' }}>
              <ShieldCheck size={28} />
            </div>
            <h3 style={{ fontSize: '1.15rem', fontWeight: 900, color: '#0f172a', margin: '0 0 8px 0' }}>
              1. Factory-Sealed Authenticity Guarantee
            </h3>
            <p style={{ fontSize: '0.88rem', color: '#64748b', lineHeight: 1.7, margin: 0 }}>
              Every Total, Shell, ZIC, Mobil, Castrol, Caltex, and Guard product comes exclusively from authorized channels with verifiable company seals and batch codes.
            </p>
          </div>

          <div className="premium-hover-card" style={{ backgroundColor: '#ffffff', border: '1px solid #e2e8f0', borderRadius: '14px', padding: '26px', boxShadow: '0 2px 10px rgba(0,0,0,0.04)' }}>
            <div style={{ width: '50px', height: '50px', borderRadius: '12px', backgroundColor: '#e0f2fe', color: '#0284c7', display: 'flex', alignItems: 'center', justifyContent: 'center', marginBottom: '16px' }}>
              <Truck size={28} />
            </div>
            <h3 style={{ fontSize: '1.15rem', fontWeight: 900, color: '#0f172a', margin: '0 0 8px 0' }}>
              2. Direct Doorstep Workshop Delivery
            </h3>
            <p style={{ fontSize: '0.88rem', color: '#64748b', lineHeight: 1.7, margin: 0 }}>
              Dedicated delivery vans operate on fixed routes across Okara, Sahiwal, Kasur, Dipalpur, and Renala Khurd so workshops stay stocked without downtime.
            </p>
          </div>

          <div className="premium-hover-card" style={{ backgroundColor: '#ffffff', border: '1px solid #e2e8f0', borderRadius: '14px', padding: '26px', boxShadow: '0 2px 10px rgba(0,0,0,0.04)' }}>
            <div style={{ width: '50px', height: '50px', borderRadius: '12px', backgroundColor: '#dcfce7', color: '#16a34a', display: 'flex', alignItems: 'center', justifyContent: 'center', marginBottom: '16px' }}>
              <Award size={28} />
            </div>
            <h3 style={{ fontSize: '1.15rem', fontWeight: 900, color: '#0f172a', margin: '0 0 8px 0' }}>
              3. Transparent Wholesale Accounts
            </h3>
            <p style={{ fontSize: '0.88rem', color: '#64748b', lineHeight: 1.7, margin: 0 }}>
              Trade-friendly carton discounts, itemized computerized invoices, and crystal-clear credit ledger statements for registered business partners.
            </p>
          </div>
        </div>
      </div>
    </div>
  );
};
