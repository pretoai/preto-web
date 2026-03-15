import { memo } from 'react';
import { Button } from '@/components/ui/button';
import { X } from 'lucide-react';
import { motion } from 'framer-motion';
import { slideDownVariants } from '@/lib/animations';

interface FilterBannerProps {
  filterType: string;
  filterValue: string;
  onClear: () => void;
}

const FilterBanner = memo(function FilterBanner({ filterType, filterValue, onClear }: FilterBannerProps) {
  return (
    <motion.div
      className="bg-blue-50 dark:bg-blue-950/20 border border-blue-200 dark:border-blue-800 rounded-lg p-3 flex items-center justify-between"
      variants={slideDownVariants}
      initial="hidden"
      animate="visible"
      exit="exit"
    >
      <div className="flex items-center gap-2">
        <span className="text-sm text-foreground">
          Filtered by <span className="font-semibold">{filterType}:</span>{' '}
          <span className="font-medium">{filterValue}</span>
        </span>
      </div>
      <Button
        variant="ghost"
        size="sm"
        onClick={onClear}
        className="h-7 px-2 hover:bg-blue-100"
      >
        <X className="w-4 h-4 mr-1" />
        Clear filter
      </Button>
    </motion.div>
  );
});

export default FilterBanner;
