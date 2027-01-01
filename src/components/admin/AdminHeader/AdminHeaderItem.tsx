import { Link } from 'react-router-dom';
import type { AdminHeaderItemType } from '../AdminHeader';
import { useState } from 'react';
import AdminHeaderDropdownItem from './AdminHeaderDropdownItem';

interface AdminHeaderItemProps {
  item: AdminHeaderItemType;
  secondSegment: string;
  thirdSegment: string;
}

const headerItemClass =
  'relative mx-[26.5px] px-[48.5px] pb-[32px] pt-[10px] text-center typo-ll-semibold  text-gray-60';
const activeHeaderClass = 'shadow-[inset_0_-4px_0_#01AEB0]';
const dropdownClass =
  'flex flex-col items-start gap-[32px] whitespace-nowrap rounded-2xl border border-gray-30 bg-[#FCFCFC] p-[30px] text-gray-50 shadow-[0_0_10px_0_rgba(0,0,0,0.10)]';

function AdminHeaderItem({ item, secondSegment, thirdSegment }: AdminHeaderItemProps) {
  const [dropdown, setDropdown] = useState<boolean>(false);

  const openDropdown = () => {
    setDropdown(true);
  };
  const closeDropdown = () => {
    setDropdown(false);
  };

  if (item.dropdown) {
    return (
      <li
        onMouseEnter={openDropdown}
        onMouseLeave={closeDropdown}
        className={`${headerItemClass} ${secondSegment === item.name ? activeHeaderClass : ''}`}
      >
        {item.text}
        {dropdown && (
          <div className="absolute left-0 top-full z-[999] w-max pt-3">
            <section className={dropdownClass}>
              {item.dropdownItems?.map((dropdownItem) => (
                <AdminHeaderDropdownItem
                  key={dropdownItem.name}
                  item={dropdownItem}
                  thirdSegment={thirdSegment}
                />
              ))}
            </section>
          </div>
        )}
      </li>
    );
  } else {
    return (
      <li className={`${headerItemClass} ${secondSegment === item.name ? activeHeaderClass : ''}`}>
        <Link to={item.link || ''}> {item.text}</Link>
      </li>
    );
  }
}

export default AdminHeaderItem;
