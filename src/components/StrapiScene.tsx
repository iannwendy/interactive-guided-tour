import React from 'react';
import styles from './StrapiScene.module.css';

interface StrapiSceneProps {
  screenId: string;
}

const PencilIcon: React.FC = () => (
  <svg viewBox="0 0 16 16" aria-hidden="true">
    <path d="M11.5 2.5a1.4 1.4 0 0 1 2 2L5.5 12.5 2 13.5l1-3.5 8.5-7.5z" />
  </svg>
);

const TrashIcon: React.FC = () => (
  <svg viewBox="0 0 16 16" aria-hidden="true">
    <path d="M3 4.5h10M6.5 4.5V3h3v1.5M4.5 4.5l.7 8.5h5.6l.7-8.5" />
  </svg>
);

const CheckIcon: React.FC = () => (
  <svg viewBox="0 0 16 16" aria-hidden="true">
    <path d="M3.5 8.5l3 3 6-6.5" />
  </svg>
);

const ModalHeaderBar: React.FC<{ badge: string; title: string; badgeBg?: string; badgeColor?: string }> = ({
  badge,
  title,
  badgeBg = '#f0f0ff',
  badgeColor = '#4945ff',
}) => (
  <div
    style={{
      height: '13%',
      minHeight: '3.2cqw',
      padding: '0 2cqw',
      borderBottom: '1px solid #eaeaef',
      display: 'flex',
      alignItems: 'center',
      justifyContent: 'space-between',
      boxSizing: 'border-box',
    }}
  >
    <div className={styles.modalTitleWrap}>
      <span
        style={{
          background: badgeBg,
          color: badgeColor,
          borderRadius: '0.35cqw',
          padding: '0.35cqw 0.55cqw',
          fontSize: '0.82cqw',
          fontWeight: 700,
        }}
      >
        {badge}
      </span>
      <span>{title}</span>
    </div>
    <div className={styles.modalClose}>×</div>
  </div>
);

export const StrapiScene: React.FC<StrapiSceneProps> = ({ screenId }) => {
  const num = Number(screenId) || 1;
  const isSimpleArticle = num >= 7;
  const hasNewBadgeSidebar = num === 7 || num === 21;
  const hasModifiedBadgeSidebar = num === 25 || num === 26;
  const isSaveActive = num === 7 || num === 21 || num === 25 || num === 26;

  const isCreateCtModal = num >= 3 && num <= 6;
  const isPickerModal = num === 9 || num === 14 || num === 17;
  const isTextBasicModal = num === 10 || num === 11;
  const isTextAdvModal = num === 12 || num === 13;
  const isRichTextModal = num === 15 || num === 16;
  const isMediaModal = num === 18 || num === 19 || num === 20 || num === 23 || num === 24;
  const hasModal =
    isCreateCtModal ||
    isPickerModal ||
    isTextBasicModal ||
    isTextAdvModal ||
    isRichTextModal ||
    isMediaModal;

  const renderCategoryRows = () => (
    <div className={styles.fieldsCard}>
      <div className={styles.fieldRow}>
        <span className={styles.dragHandle}>⋮⋮</span>
        <span className={`${styles.fieldTypeBadge} ${styles.badgeText}`}>Aa</span>
        <span className={styles.fieldName}>name</span>
        <span className={styles.fieldMeta}>Text</span>
        <div className={styles.fieldActions}>
          <span className={styles.rowIcon}>
            <PencilIcon />
          </span>
          <span className={styles.rowIcon}>
            <TrashIcon />
          </span>
        </div>
      </div>
      <div className={styles.fieldRow}>
        <span className={styles.dragHandle}>⋮⋮</span>
        <span className={`${styles.fieldTypeBadge} ${styles.badgeUid}`}>⌘</span>
        <span className={styles.fieldName}>slug</span>
        <span className={styles.fieldMeta}>UID</span>
        <div className={styles.fieldActions}>
          <span className={styles.rowIcon}>
            <PencilIcon />
          </span>
          <span className={styles.rowIcon}>
            <TrashIcon />
          </span>
        </div>
      </div>
      <div className={styles.fieldRow}>
        <span className={styles.dragHandle}>⋮⋮</span>
        <span className={`${styles.fieldTypeBadge} ${styles.badgeRelation}`}>⇄</span>
        <span className={styles.fieldName}>articles</span>
        <span className={styles.fieldMeta}>Relation (oneToMany) with Article</span>
        <div className={styles.fieldActions}>
          <span className={styles.rowIcon}>
            <PencilIcon />
          </span>
          <span className={styles.rowIcon}>
            <TrashIcon />
          </span>
        </div>
      </div>
      <div className={styles.fieldRow}>
        <span className={styles.dragHandle}>⋮⋮</span>
        <span className={`${styles.fieldTypeBadge} ${styles.badgeText}`}>Aa</span>
        <span className={styles.fieldName}>description</span>
        <span className={styles.fieldMeta}>Text</span>
        <div className={styles.fieldActions}>
          <span className={styles.rowIcon}>
            <PencilIcon />
          </span>
          <span className={styles.rowIcon}>
            <TrashIcon />
          </span>
        </div>
      </div>
      <div className={styles.fieldsFooter}>
        <span>+</span>
        <span>Add another field to this collection type</span>
      </div>
    </div>
  );

  const renderSimpleArticleRows = () => (
    <div className={styles.fieldsCard}>
      <div className={styles.fieldRow}>
        <span className={styles.dragHandle}>⋮⋮</span>
        <span className={`${styles.fieldTypeBadge} ${styles.badgeText}`}>Aa</span>
        <span className={styles.fieldName}>title</span>
        <span className={styles.fieldMeta}>Text</span>
        <div className={styles.fieldActions}>
          {num === 21 && (
            <span className={`${styles.fieldStatusPill} ${styles.statusNew}`}>New</span>
          )}
          <span className={styles.rowIcon}>
            <PencilIcon />
          </span>
          <span className={styles.rowIcon}>
            <TrashIcon />
          </span>
        </div>
      </div>
      <div className={styles.fieldRow}>
        <span className={styles.dragHandle}>⋮⋮</span>
        <span className={`${styles.fieldTypeBadge} ${styles.badgeRichText}`}>≡</span>
        <span className={styles.fieldName}>body</span>
        <span className={styles.fieldMeta}>Rich text (Blocks)</span>
        <div className={styles.fieldActions}>
          {num === 21 && (
            <span className={`${styles.fieldStatusPill} ${styles.statusNew}`}>New</span>
          )}
          <span className={styles.rowIcon}>
            <PencilIcon />
          </span>
          <span className={styles.rowIcon}>
            <TrashIcon />
          </span>
        </div>
      </div>
      <div className={styles.fieldRow}>
        <span className={styles.dragHandle}>⋮⋮</span>
        <span className={`${styles.fieldTypeBadge} ${styles.badgeMedia}`}>▣</span>
        <span className={styles.fieldName}>cover</span>
        <span className={styles.fieldMeta}>Media</span>
        <div className={styles.fieldActions}>
          {num === 21 && (
            <span className={`${styles.fieldStatusPill} ${styles.statusNew}`}>New</span>
          )}
          {(num === 25 || num === 26) && (
            <span className={`${styles.fieldStatusPill} ${styles.statusModified}`}>Modified</span>
          )}
          <span className={styles.rowIcon}>
            <PencilIcon />
          </span>
          <span className={styles.rowIcon}>
            <TrashIcon />
          </span>
        </div>
      </div>
      <div className={styles.fieldsFooter}>
        <span>+</span>
        <span>Add another field to this collection type</span>
      </div>
    </div>
  );

  return (
    <div className={styles.scene} aria-hidden="true" data-scene-id={screenId}>
      {/* Left Admin Icon Rail */}
      <div className={styles.rail}>
        <div className={styles.brandMark}>
          <svg viewBox="0 0 24 24" aria-hidden="true">
            <path d="M5 4h11v4H9v4h10v8H8v-4h7v-4H5V4z" />
          </svg>
        </div>
        <div className={styles.railIcons}>
          <div className={styles.railItem}>
            <svg viewBox="0 0 20 20">
              <path d="M3 9.5L10 3l7 6.5V17h-4.5v-4.5h-5V17H3V9.5z" />
            </svg>
          </div>
          <div className={styles.railItem}>
            <svg viewBox="0 0 20 20">
              <path d="M13.5 3.5l3 3-9 9H4.5v-3l9-9z" />
            </svg>
          </div>
          <div className={styles.railItem}>
            <svg viewBox="0 0 20 20">
              <path d="M4 5h5v5H4V5zm7 0h5v5h-5V5zM4 12h5v5H4v-5zm7 2.5h5" />
            </svg>
          </div>
          <div className={`${styles.railItem} ${styles.railItemActive}`}>
            <svg viewBox="0 0 20 20">
              <path d="M4 4h12v12H4V4zm0 4h12M8 8v8" />
            </svg>
          </div>
          <div className={styles.railItem}>
            <svg viewBox="0 0 20 20">
              <path d="M5 13a3.5 3.5 0 0 1 0-7 4.5 4.5 0 0 1 8.5-1A3.5 3.5 0 0 1 15 13H5z" />
            </svg>
          </div>
          <div className={styles.railItem}>
            <svg viewBox="0 0 20 20">
              <path d="M4 6h12l-1.2 8.5H5.2L4 6zm3 0V4.5a3 3 0 0 1 6 0V6" />
            </svg>
          </div>
          <div className={styles.railItem}>
            <svg viewBox="0 0 20 20">
              <circle cx="10" cy="10" r="3" />
              <path d="M10 3v2m0 10v2m7-7h-2M5 10H3" />
            </svg>
          </div>
        </div>
        <div className={styles.railAvatar}>KD</div>
      </div>

      {/* Content-Type Builder Sub-Navigation */}
      <div className={styles.subnav}>
        <div className={styles.subnavTitle}>Content-Type Builder</div>
      </div>

      <div className={`${styles.saveBtn} ${isSaveActive ? styles.saveBtnActive : ''}`}>Save</div>
      <div className={styles.moreBtn}>···</div>
      <div className={styles.searchInput}>
        <svg viewBox="0 0 16 16" aria-hidden="true">
          <circle cx="7" cy="7" r="4.5" />
          <path d="M10.5 10.5L14 14" />
        </svg>
        <span>Search</span>
      </div>

      {/* Collection Types List */}
      <div className={styles.navSection} style={{ top: '22.8%' }}>
        <span className={styles.navSectionLeft}>
          <span>COLLECTION TYPES</span>
          <span className={styles.navCount}>{isSimpleArticle ? 5 : 4}</span>
        </span>
        <span className={styles.navPlus}>+</span>
      </div>

      <div className={styles.navItem} style={{ top: '27%' }}>
        <span className={styles.navItemLabel}>
          <span className={styles.navDot} />
          <span>Article</span>
        </span>
      </div>
      <div className={styles.navItem} style={{ top: '31.4%' }}>
        <span className={styles.navItemLabel}>
          <span className={styles.navDot} />
          <span>Author</span>
        </span>
      </div>
      <div
        className={`${styles.navItem} ${!isSimpleArticle ? styles.navItemActive : ''}`}
        style={{ top: '35.8%' }}
      >
        <span className={styles.navItemLabel}>
          <span className={styles.navDot} />
          <span>Category</span>
        </span>
      </div>

      {isSimpleArticle ? (
        <>
          <div
            className={`${styles.navItem} ${styles.navItemTall} ${styles.navItemActive}`}
            style={{ top: '40.63%' }}
          >
            <span className={styles.navItemLabel}>
              <span className={styles.navDot} />
              <span>Simple article</span>
            </span>
            {hasNewBadgeSidebar && (
              <span className={`${styles.navStatusBadge} ${styles.statusNew}`}>N</span>
            )}
            {hasModifiedBadgeSidebar && (
              <span className={`${styles.navStatusBadge} ${styles.statusModified}`}>M</span>
            )}
          </div>
          <div className={styles.navItem} style={{ top: '47.2%' }}>
            <span className={styles.navItemLabel}>
              <span className={styles.navDot} />
              <span>User</span>
            </span>
          </div>
        </>
      ) : (
        <div className={styles.navItem} style={{ top: '40.2%' }}>
          <span className={styles.navItemLabel}>
            <span className={styles.navDot} />
            <span>User</span>
          </span>
        </div>
      )}

      {/* Single Types List */}
      <div className={styles.navSection} style={{ top: isSimpleArticle ? '54.2%' : '49.2%' }}>
        <span className={styles.navSectionLeft}>
          <span>SINGLE TYPES</span>
          <span className={styles.navCount}>2</span>
        </span>
        <span className={styles.navPlus}>+</span>
      </div>
      <div className={styles.navItem} style={{ top: isSimpleArticle ? '58.4%' : '53.4%' }}>
        <span className={styles.navItemLabel}>
          <span className={styles.navDot} />
          <span>About</span>
        </span>
      </div>
      <div className={styles.navItem} style={{ top: isSimpleArticle ? '62.8%' : '57.8%' }}>
        <span className={styles.navItemLabel}>
          <span className={styles.navDot} />
          <span>Global</span>
        </span>
      </div>

      {/* Components List */}
      <div className={styles.navSection} style={{ top: isSimpleArticle ? '69.8%' : '66.2%' }}>
        <span className={styles.navSectionLeft}>
          <span>COMPONENTS</span>
        </span>
        <span className={styles.navPlus}>+</span>
      </div>
      <div className={styles.navSubGroup} style={{ top: isSimpleArticle ? '74%' : '70.5%' }}>
        <div className={styles.navSubGroupHeader}>
          <span>⌄</span>
          <span>Shared</span>
        </div>
        <div className={styles.navSubChild}>Media</div>
        <div className={styles.navSubChild}>Quote</div>
        <div className={styles.navSubChild}>Rich text</div>
        <div className={styles.navSubChild}>Seo</div>
        <div className={styles.navSubChild}>Slider</div>
      </div>

      {/* Main Content Area Header */}
      <div className={styles.mainHeaderTitle}>
        {isSimpleArticle ? 'Simple article' : 'Category'}
      </div>
      <div className={styles.headerIconBtn}>ⓘ</div>
      <div className={styles.configureBtn}>Configure the view</div>
      <div className={styles.editHeaderBtn}>Edit</div>
      <div className={styles.addFieldHeaderBtn}>+ Add another field</div>

      {/* Main Area Body */}
      {!isSimpleArticle && renderCategoryRows()}
      {isSimpleArticle && num >= 7 && num <= 20 && (
        <>
          <div className={styles.emptyCard}>
            <div className={styles.emptyIllustration}>
              <svg width="24" height="24" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2">
                <rect x="4" y="4" width="16" height="16" rx="3" />
                <path d="M12 8v8M8 12h8" />
              </svg>
            </div>
            <div className={styles.emptyTitle}>Add your first field to this collection-type</div>
          </div>
          <div className={styles.emptyCta}>+ Add another field</div>
        </>
      )}
      {isSimpleArticle && num >= 21 && renderSimpleArticleRows()}

      {/* Screen 02: New Collection-Type Popover */}
      {num === 2 && (
        <div
          className={styles.popoverMenu}
          style={{ left: '19.1%', top: '27.2%', width: '15.8%' }}
        >
          <div className={`${styles.popoverItem} ${styles.popoverItemHighlight}`}>
            <span>+</span>
            <span>New Collection-Type</span>
          </div>
          <div className={styles.popoverItem}>
            <span>📁</span>
            <span>New folder</span>
          </div>
        </div>
      )}

      {/* Screen 26: ... Undo Dropdown */}
      {num === 26 && (
        <div
          className={styles.popoverMenu}
          style={{ left: '18.36%', top: '14.2%', width: '15.8%' }}
        >
          <div className={`${styles.popoverItem} ${styles.popoverItemHighlight}`}>
            <span>↶</span>
            <span>Undo last change</span>
          </div>
          <div className={`${styles.popoverItem} ${styles.popoverItemMuted}`}>
            <span>↷</span>
            <span>Redo last change</span>
          </div>
          <div className={`${styles.popoverItem} ${styles.popoverItemDanger}`}>
            <span>🗑</span>
            <span>Discard all changes</span>
          </div>
        </div>
      )}

      {/* Modal Backdrop */}
      {hasModal && <div className={styles.modalBackdrop} />}

      {/* Screens 03-06: Create a collection type modal */}
      {isCreateCtModal && (
        <>
          <div className={styles.modal} style={{ top: '23.5%', height: '46.5%' }}>
            <ModalHeaderBar badge="CT" title="Create a collection type" />
            <div className={styles.modalSubheader}>
              <div>
                <div className={styles.modalSubtitleTitle}>Configurations</div>
                <div className={styles.modalSubtitleDesc}>A type for modeling data</div>
              </div>
              <div className={styles.modalTabs}>
                <div
                  className={`${styles.modalTab} ${num <= 4 ? styles.modalTabActive : ''}`}
                >
                  BASIC SETTINGS
                </div>
                <div
                  className={`${styles.modalTab} ${num >= 5 ? styles.modalTabActive : ''}`}
                >
                  ADVANCED SETTINGS
                </div>
              </div>
            </div>
            <div className={styles.modalBody} style={{ paddingTop: num <= 4 ? '1.2cqw' : '1.4cqw' }}>
              {num <= 4 ? (
                <div className={styles.formGrid}>
                  <div className={styles.formField}>
                    <div className={styles.formLabel}>Display name</div>
                    <div style={{ height: '3.2cqw' }} />
                  </div>
                  <div className={styles.formField}>
                    <div className={styles.formLabel}>API ID (Singular)</div>
                    <div className={`${styles.formInput} ${styles.formInputDisabled}`}>
                      {num === 4 ? 'simple-article' : ''}
                    </div>
                    <div className={styles.formHint}>
                      The UID is used to generate the API routes and databases tables/collections
                    </div>
                  </div>
                  <div className={styles.formField}>
                    <div className={styles.formLabel}>
                      Select a folder or enter a value to create a new one
                    </div>
                    <div className={styles.formInput} style={{ color: '#8e8ea9' }}>
                      Select or enter a value
                    </div>
                  </div>
                  <div className={styles.formField}>
                    <div className={styles.formLabel}>API ID (Plural)</div>
                    <div className={`${styles.formInput} ${styles.formInputDisabled}`}>
                      {num === 4 ? 'simple-articles' : ''}
                    </div>
                  </div>
                </div>
              ) : (
                <div className={styles.formGrid} style={{ paddingTop: '6.7cqw' }}>
                  <div className={styles.checkboxRow}>
                    <div className={`${styles.checkboxBox} ${styles.checkboxChecked}`}>
                      <CheckIcon />
                    </div>
                    <div>
                      <div className={styles.formLabel}>Draft &amp; publish</div>
                      <div className={styles.formHint}>
                        Allows writing a draft version of an entry, before it is published
                      </div>
                    </div>
                  </div>
                  <div className={styles.checkboxRow}>
                    <div style={{ width: '1.35cqw', flexShrink: 0 }} />
                    <div>
                      <div className={styles.formLabel}>Internationalization</div>
                      <div className={styles.formHint}>
                        Allows translating an entry into different languages
                      </div>
                    </div>
                  </div>
                </div>
              )}
            </div>
            <div className={styles.modalFooter}>
              <div className={styles.btnSecondary}>Cancel</div>
              <div
                className={`${styles.btnPrimary} ${num === 3 ? styles.btnMuted : ''}`}
                style={num === 6 ? { opacity: 0 } : undefined}
              >
                Continue
              </div>
            </div>
          </div>
          {/* Exact-coordinate overlay anchors for Create CT modal */}
          {num <= 4 && (
            <div
              style={{
                position: 'absolute',
                left: '20.16%',
                top: '46.38%',
                width: '29.14%',
                height: '4.75%',
                border: '1px solid #4945ff',
                borderRadius: '0.35cqw',
                background: '#ffffff',
                display: 'flex',
                alignItems: 'center',
                padding: '0 0.9cqw',
                fontSize: '1.05cqw',
                color: '#32324d',
                boxSizing: 'border-box',
                zIndex: 5,
              }}
            >
              {num === 4 ? 'Simple article' : ''}
            </div>
          )}
          {num >= 5 && (
            <div
              className={`${styles.checkboxBox} ${num === 6 ? styles.checkboxChecked : ''}`}
              style={{
                position: 'absolute',
                left: '50.47%',
                top: '52%',
                width: '1.56%',
                height: '2.5%',
                margin: 0,
                zIndex: 5,
                boxSizing: 'border-box',
              }}
            >
              {num === 6 && <CheckIcon />}
            </div>
          )}
          {num === 6 && (
            <div
              className={styles.btnPrimary}
              style={{
                position: 'absolute',
                left: '74.04%',
                top: '64.12%',
                width: '6.82%',
                height: '4%',
                zIndex: 5,
                boxSizing: 'border-box',
              }}
            >
              Continue
            </div>
          )}
        </>
      )}

      {/* Screens 09, 14, 17: Select a field modal */}
      {isPickerModal && (
        <div className={styles.modal} style={{ top: '15.5%', height: '66.5%' }}>
          <ModalHeaderBar badge="CT" title="Select a field for your collection type" />
          <div className={styles.modalBody} style={{ paddingTop: '2.2cqw' }}>
            <div className={styles.pickerGrid}>
              <div className={styles.pickerCard}>
                <span className={`${styles.fieldTypeBadge} ${styles.badgeText}`}>Aa</span>
                <div>
                  <div className={styles.pickerTitle}>Text</div>
                  <div className={styles.pickerDesc}>Small or long text like title or description</div>
                </div>
              </div>
              <div className={styles.pickerCard}>
                <span className={`${styles.fieldTypeBadge} ${styles.badgeUid}`}>✓</span>
                <div>
                  <div className={styles.pickerTitle}>Boolean</div>
                  <div className={styles.pickerDesc}>Yes or no, 1 or 0, true or false</div>
                </div>
              </div>
              <div className={styles.pickerCard}>
                <span className={`${styles.fieldTypeBadge} ${styles.badgeRichText}`}>≡</span>
                <div>
                  <div className={styles.pickerTitle}>Rich text (Blocks)</div>
                  <div className={styles.pickerDesc}>The new JSON-based rich text editor</div>
                </div>
              </div>
              <div className={styles.pickerCard}>
                <span className={`${styles.fieldTypeBadge} ${styles.badgeRelation}`}>{'{}'}</span>
                <div>
                  <div className={styles.pickerTitle}>JSON</div>
                  <div className={styles.pickerDesc}>Data in JSON format</div>
                </div>
              </div>
              <div className={styles.pickerCard}>
                <span className={`${styles.fieldTypeBadge} ${styles.badgeText}`}>123</span>
                <div>
                  <div className={styles.pickerTitle}>Number</div>
                  <div className={styles.pickerDesc}>Numbers (integer, float, decimal)</div>
                </div>
              </div>
              <div className={styles.pickerCard}>
                <span className={`${styles.fieldTypeBadge} ${styles.badgeUid}`}>@</span>
                <div>
                  <div className={styles.pickerTitle}>Email</div>
                  <div className={styles.pickerDesc}>Email field with validations format</div>
                </div>
              </div>
              <div className={styles.pickerCard}>
                <span className={`${styles.fieldTypeBadge} ${styles.badgeRichText}`}>📅</span>
                <div>
                  <div className={styles.pickerTitle}>Date</div>
                  <div className={styles.pickerDesc}>A date picker with hours, minutes and seconds</div>
                </div>
              </div>
              <div className={styles.pickerCard}>
                <span className={`${styles.fieldTypeBadge} ${styles.badgeMedia}`}>•••</span>
                <div>
                  <div className={styles.pickerTitle}>Password</div>
                  <div className={styles.pickerDesc}>Password field with encryption</div>
                </div>
              </div>
              <div className={styles.pickerCard}>
                <span className={`${styles.fieldTypeBadge} ${styles.badgeMedia}`}>▣</span>
                <div>
                  <div className={styles.pickerTitle}>Media</div>
                  <div className={styles.pickerDesc}>Files like images, videos, etc</div>
                </div>
              </div>
              <div className={styles.pickerCard}>
                <span className={`${styles.fieldTypeBadge} ${styles.badgeRelation}`}>☰</span>
                <div>
                  <div className={styles.pickerTitle}>Enumeration</div>
                  <div className={styles.pickerDesc}>List of values, then pick one</div>
                </div>
              </div>
            </div>
          </div>
        </div>
      )}

      {/* Screens 10-11: Add new Text field (Basic settings) */}
      {isTextBasicModal && (
        <>
          <div className={styles.modal} style={{ top: '20.5%', height: '52.5%' }}>
            <ModalHeaderBar badge="Aa" title="Add new Text field" badgeBg="#eafbe7" badgeColor="#328048" />
            <div className={styles.modalSubheader}>
              <div>
                <div className={styles.modalSubtitleTitle}>Settings</div>
                <div className={styles.modalSubtitleDesc}>Text field configuration</div>
              </div>
              <div className={styles.modalTabs}>
                <div className={`${styles.modalTab} ${styles.modalTabActive}`}>BASIC SETTINGS</div>
                <div className={styles.modalTab}>ADVANCED SETTINGS</div>
              </div>
            </div>
            <div className={styles.modalBody} style={{ paddingTop: '2.2cqw' }}>
              <div className={styles.formGrid}>
                <div className={styles.formField}>
                  <div className={styles.formLabel}>Name</div>
                  <div style={{ height: '3.2cqw' }} />
                  <div className={styles.formHint}>No space is allowed for the name of the attribute</div>
                </div>
                <div className={styles.formField}>
                  <div className={styles.formLabel}>Type</div>
                  <div className={styles.radioCards}>
                    <div className={`${styles.radioCard} ${styles.radioCardSelected}`}>
                      <div className={styles.radioCircle}>
                        <div className={styles.radioDot} />
                      </div>
                      <div>
                        <div className={styles.radioTitle}>Short text</div>
                        <div className={styles.radioDesc}>Best for titles, names</div>
                      </div>
                    </div>
                    <div className={styles.radioCard}>
                      <div className={styles.radioCircle} />
                      <div>
                        <div className={styles.radioTitle}>Long text</div>
                        <div className={styles.radioDesc}>Best for descriptions</div>
                      </div>
                    </div>
                  </div>
                </div>
              </div>
            </div>
            <div className={styles.modalFooter}>
              <div className={styles.btnSecondary}>Cancel</div>
              <div className={styles.footerRight}>
                <div className={styles.btnOutlineAccent}>+ Add another field</div>
                <div className={styles.btnPrimary}>Finish</div>
              </div>
            </div>
          </div>
          <div
            style={{
              position: 'absolute',
              left: '20.16%',
              top: '43.26%',
              width: '29.14%',
              height: '4.75%',
              border: '1px solid #4945ff',
              borderRadius: '0.35cqw',
              background: '#ffffff',
              display: 'flex',
              alignItems: 'center',
              padding: '0 0.9cqw',
              fontSize: '1.05cqw',
              color: '#32324d',
              boxSizing: 'border-box',
              zIndex: 5,
            }}
          >
            {num === 11 ? 'title' : ''}
          </div>
        </>
      )}

      {/* Screens 12-13: Add new Text field (Advanced settings) */}
      {isTextAdvModal && (
        <>
          <div className={styles.modal} style={{ top: '6.5%', height: '87.5%' }}>
            <ModalHeaderBar badge="Aa" title="Add new Text field" badgeBg="#eafbe7" badgeColor="#328048" />
            <div className={styles.modalSubheader}>
              <div>
                <div className={styles.modalSubtitleTitle}>Settings</div>
                <div className={styles.modalSubtitleDesc}>Text field configuration</div>
              </div>
              <div className={styles.modalTabs}>
                <div className={styles.modalTab}>BASIC SETTINGS</div>
                <div className={`${styles.modalTab} ${styles.modalTabActive}`}>ADVANCED SETTINGS</div>
              </div>
            </div>
            <div className={styles.modalBody}>
              <div className={styles.formGrid}>
                <div className={styles.formField}>
                  <div className={styles.formLabel}>Default value</div>
                  <div className={styles.formInput} />
                </div>
                <div className={styles.formField}>
                  <div className={styles.formLabel}>RegExp pattern</div>
                  <div className={styles.formInput} />
                </div>
              </div>
              <div style={{ marginTop: '2.4cqw', fontSize: '0.92cqw', fontWeight: 700, color: '#32324d' }}>
                Settings
              </div>
              <div className={styles.formGrid} style={{ marginTop: '3cqw' }}>
                <div className={styles.checkboxRow}>
                  <div style={{ width: '1.35cqw' }} />
                  <div>
                    <div className={styles.formLabel}>Required field</div>
                    <div className={styles.formHint}>
                      You won&apos;t be able to create an entry if this field is empty
                    </div>
                  </div>
                </div>
                <div className={styles.checkboxRow}>
                  <div className={styles.checkboxBox} />
                  <div>
                    <div className={styles.formLabel}>Unique field</div>
                    <div className={styles.formHint}>
                      You won&apos;t be able to create an entry if there is an existing entry with identical content
                    </div>
                  </div>
                </div>
                <div className={styles.checkboxRow}>
                  <div className={styles.checkboxBox} />
                  <div>
                    <div className={styles.formLabel}>Maximum length</div>
                    <div className={styles.formHint}>Set a maximum character limit</div>
                  </div>
                </div>
                <div className={styles.checkboxRow}>
                  <div className={styles.checkboxBox} />
                  <div>
                    <div className={styles.formLabel}>Minimum length</div>
                    <div className={styles.formHint}>Set a minimum character limit</div>
                  </div>
                </div>
                <div className={styles.checkboxRow}>
                  <div className={styles.checkboxBox} />
                  <div>
                    <div className={styles.formLabel}>Private field</div>
                    <div className={styles.formHint}>
                      This field will not show up in the API response
                    </div>
                  </div>
                </div>
                <div className={styles.checkboxRow}>
                  <div className={`${styles.checkboxBox} ${styles.checkboxChecked}`}>
                    <CheckIcon />
                  </div>
                  <div>
                    <div className={styles.formLabel}>Enable localization for this field</div>
                    <div className={styles.formHint}>
                      The field can have different values in each locale
                    </div>
                  </div>
                </div>
              </div>
            </div>
            <div className={styles.modalFooter}>
              <div className={styles.btnSecondary}>Cancel</div>
              <div className={styles.footerRight}>
                <div className={styles.btnOutlineAccent} style={{ opacity: 0 }}>
                  + Add another field
                </div>
                <div className={styles.btnPrimary}>Finish</div>
              </div>
            </div>
          </div>
          {/* Exact-coordinate Required field checkbox & + Add another field */}
          <div
            className={`${styles.checkboxBox} ${num === 13 ? styles.checkboxChecked : ''}`}
            style={{
              position: 'absolute',
              left: '20.08%',
              top: '45.25%',
              width: '1.56%',
              height: '2.5%',
              margin: 0,
              zIndex: 5,
              boxSizing: 'border-box',
            }}
          >
            {num === 13 && <CheckIcon />}
          </div>
          <div
            className={styles.btnOutlineAccent}
            style={{
              position: 'absolute',
              left: '62.35%',
              top: '88.36%',
              width: '12.49%',
              height: '4%',
              zIndex: 5,
              boxSizing: 'border-box',
              padding: 0,
            }}
          >
            + Add another field
          </div>
        </>
      )}

      {/* Screens 15-16: Add new Rich text (Blocks) field */}
      {isRichTextModal && (
        <>
          <div className={styles.modal} style={{ top: '24%', height: '48.5%' }}>
            <ModalHeaderBar
              badge="≡"
              title="Add new Rich text (Blocks) field"
              badgeBg="#eaf5ff"
              badgeColor="#0c75af"
            />
            <div className={styles.modalSubheader}>
              <div>
                <div className={styles.modalSubtitleTitle}>Settings</div>
                <div className={styles.modalSubtitleDesc}>Rich text (Blocks) configuration</div>
              </div>
              <div className={styles.modalTabs}>
                <div className={`${styles.modalTab} ${styles.modalTabActive}`}>BASIC SETTINGS</div>
                <div className={styles.modalTab}>ADVANCED SETTINGS</div>
              </div>
            </div>
            <div className={styles.modalBody} style={{ paddingTop: '4.2cqw' }}>
              <div className={styles.formField} style={{ width: '48%' }}>
                <div className={styles.formLabel}>Name</div>
                <div style={{ height: '3.2cqw' }} />
                <div className={styles.formHint}>No space is allowed for the name of the attribute</div>
              </div>
            </div>
            <div className={styles.modalFooter}>
              <div className={styles.btnSecondary}>Cancel</div>
              <div className={styles.footerRight}>
                <div className={styles.btnOutlineAccent} style={{ opacity: 0 }}>
                  + Add another field
                </div>
                <div className={styles.btnPrimary}>Finish</div>
              </div>
            </div>
          </div>
          <div
            style={{
              position: 'absolute',
              left: '20.16%',
              top: '52.13%',
              width: '28.98%',
              height: '4.75%',
              border: '1px solid #4945ff',
              borderRadius: '0.35cqw',
              background: '#ffffff',
              display: 'flex',
              alignItems: 'center',
              padding: '0 0.9cqw',
              fontSize: '1.05cqw',
              color: '#32324d',
              boxSizing: 'border-box',
              zIndex: 5,
            }}
          >
            {num === 16 ? 'body' : ''}
          </div>
          <div
            className={styles.btnOutlineAccent}
            style={{
              position: 'absolute',
              left: '62.35%',
              top: '66.62%',
              width: '12.49%',
              height: '4%',
              zIndex: 5,
              boxSizing: 'border-box',
              padding: 0,
            }}
          >
            + Add another field
          </div>
        </>
      )}

      {/* Screens 18-20, 23-24: Add / Edit Media field */}
      {isMediaModal && (
        <>
          <div className={styles.modal} style={{ top: '18%', height: '62.5%' }}>
            <ModalHeaderBar
              badge="▣"
              title={num >= 23 ? 'Edit cover' : 'Add new Media field'}
              badgeBg="#f3ecff"
              badgeColor="#7b42bc"
            />
            <div className={styles.modalSubheader}>
              <div>
                <div className={styles.modalSubtitleTitle}>Settings</div>
                <div className={styles.modalSubtitleDesc}>Media field configuration</div>
              </div>
              <div className={styles.modalTabs}>
                <div className={`${styles.modalTab} ${styles.modalTabActive}`}>BASIC SETTINGS</div>
                <div className={styles.modalTab}>ADVANCED SETTINGS</div>
              </div>
            </div>
            <div className={styles.modalBody} style={{ paddingTop: '2.5cqw' }}>
              <div className={styles.formField} style={{ width: '48%' }}>
                <div className={styles.formLabel}>Name</div>
                <div style={{ height: '3.2cqw' }} />
              </div>
              <div className={styles.formLabel} style={{ marginTop: '2.2cqw' }}>
                Type
              </div>
            </div>
            <div className={styles.modalFooter}>
              <div className={styles.btnSecondary}>Cancel</div>
              <div className={styles.footerRight}>
                {num <= 20 && <div className={styles.btnOutlineAccent}>+ Add another field</div>}
                <div className={styles.btnPrimary} style={{ opacity: 0 }}>
                  Finish
                </div>
              </div>
            </div>
          </div>

          <div
            style={{
              position: 'absolute',
              left: '20.16%',
              top: '44.25%',
              width: '28.98%',
              height: '4.75%',
              border: '1px solid #4945ff',
              borderRadius: '0.35cqw',
              background: '#ffffff',
              display: 'flex',
              alignItems: 'center',
              padding: '0 0.9cqw',
              fontSize: '1.05cqw',
              color: '#32324d',
              boxSizing: 'border-box',
              zIndex: 5,
            }}
          >
            {num >= 19 ? 'cover' : ''}
          </div>

          {/* Multiple media card */}
          <div
            className={`${styles.radioCard} ${num === 24 ? styles.radioCardSelected : ''}`}
            style={{
              position: 'absolute',
              left: '20.08%',
              top: '57.62%',
              width: '29.14%',
              height: '9.75%',
              zIndex: 5,
              boxSizing: 'border-box',
            }}
          >
            <div className={styles.radioCircle}>{num === 24 && <div className={styles.radioDot} />}</div>
            <div>
              <div className={styles.radioTitle}>Multiple media</div>
              <div className={styles.radioDesc}>Best for sliders, carousels or multiple files download</div>
            </div>
          </div>

          {/* Single media card */}
          <div
            className={`${styles.radioCard} ${num === 20 || num === 23 ? styles.radioCardSelected : ''}`}
            style={{
              position: 'absolute',
              left: '50.47%',
              top: '57.62%',
              width: '29.14%',
              height: '9.75%',
              zIndex: 5,
              boxSizing: 'border-box',
            }}
          >
            <div className={styles.radioCircle}>
              {(num === 20 || num === 23) && <div className={styles.radioDot} />}
            </div>
            <div>
              <div className={styles.radioTitle}>Single media</div>
              <div className={styles.radioDesc}>Best for avatar, profile picture or cover</div>
            </div>
          </div>

          <div
            className={styles.btnPrimary}
            style={{
              position: 'absolute',
              left: '75.47%',
              top: '74.61%',
              width: '5.39%',
              height: '4%',
              zIndex: 5,
              boxSizing: 'border-box',
              padding: 0,
            }}
          >
            Finish
          </div>
        </>
      )}
    </div>
  );
};
