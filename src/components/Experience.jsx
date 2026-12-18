import React from 'react';
import { motion } from 'framer-motion';
import { Briefcase, GraduationCap } from 'lucide-react';
import { usePortfolio } from '../context/PortfolioContext';

const TimelineItem = ({ data, index, total }) => {
  return (
    <motion.div
      // Di mobile kita hilangkan efek x: -50/50 agar tidak "balapan" dengan layar sempit
      initial={{ opacity: 0, y: 20 }}
      whileInView={{ opacity: 1, y: 0 }}
      viewport={{ once: true, amount: 0.1 }}
      transition={{ duration: 0.5, delay: index * 0.1 }}
      className="flex mb-10 last:mb-0 relative"
    >
      {/* Circle Icon */}
      <div className="flex flex-col items-center mr-3 md:mr-6 z-10">
        <div className="w-8 h-8 md:w-10 md:h-10 rounded-full bg-primary/10 text-primary flex items-center justify-center border border-primary/50 shadow-[0_0_10px_rgba(100,255,218,0.2)]">
          {data.type === 'education' ? <GraduationCap size={18} /> : <Briefcase size={18} />}
        </div>
        {/* Garis Vertikal */}
        {index < total - 1 && (
          <div className="h-full w-[1px] bg-gradient-to-b from-primary/50 to-transparent absolute top-8 md:top-10" />
        )}
      </div>

      {/* Konten Detail */}
      <div className="flex-1 p-4 md:p-6 bg-dark-card/50 backdrop-blur-sm rounded-xl border border-white/5 hover:border-primary/30 transition-all duration-300">
        <div className="flex flex-col sm:flex-row sm:justify-between sm:items-center gap-1 mb-2">
          <h3 className="text-base md:text-xl font-bold text-white leading-tight">
            {data.title}
          </h3>
          <span className="text-[10px] md:text-xs font-medium text-primary bg-primary/10 px-2 py-0.5 rounded-full w-fit">
            {data.date}
          </span>
        </div>

        <p className="text-sm md:text-md font-medium text-gray-400 mb-3 italic">
          {data.company}
        </p>

        <ul className="space-y-2 text-gray-400 text-xs md:text-sm">
          {data.points.map((point, i) => (
            <li key={i} className="flex items-start">
              <span className="text-primary mr-2">•</span>
              <span>{point}</span>
            </li>
          ))}
        </ul>
      </div>
    </motion.div>
  );
};

const Experience = () => {
  const { experience } = usePortfolio();
  return (
    <section id="experience" className="py-16 md:py-24 px-6 max-w-4xl mx-auto text-white">
      {/* Judul Section */}
      <motion.div
        initial={{ opacity: 0, y: 30 }}
        whileInView={{ opacity: 1, y: 0 }}
        viewport={{ once: true, amount: 0.2 }}
        transition={{ duration: 0.8 }}
        className="mb-12"
      >
        <h2 className="text-2xl md:text-5xl font-bold mb-3 text-white">
          <span className="text-primary">03.</span> Experience
        </h2>
        <div className="h-1 w-16 bg-primary" />
      </motion.div>

      {/* Container Timeline */}
      <div className="relative">
        {experience.map((item, index) => (
          <TimelineItem key={item.id} data={item} index={index} total={experience.length} />
        ))}
      </div>
    </section>
  );
};

export default Experience;