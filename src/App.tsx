import React, { useState } from 'react';
import { FamilyOSProvider, useFamilyOS } from './store/FamilyOSContext';
import { FamilyOSRoyalIndigoSidebar } from './components/FamilyOSRoyalIndigoSidebar';
import { FamilyOSTopBar } from './components/FamilyOSTopBar';
import { SpaceTabBar } from './components/SpaceTabBar';
import { UniversalModals } from './components/UniversalModals';
import { PeacefulCoverScreen } from './screens/PeacefulCoverScreen';
import { AuthOnboardingGate } from './screens/AuthOnboardingGate';
import { KitchenWorkspace } from './screens/KitchenWorkspace';
import { ChoresWorkspace } from './screens/ChoresWorkspace';
import { OutfitStudioPanel, WardrobeWorkspace } from './screens/WardrobeWorkspace';
import { BodyCareWorkspace } from './screens/BodyCareWorkspace';
import { LibraryGrowthWorkspace } from './screens/LibraryGrowthWorkspace';
import { CookingModeScreen, RecipeDetailScreen } from './screens/RecipeDetailCookingScreens';
import { SpaceWishlistView } from './screens/SpaceWishlistScreen';
import { RelationshipsScreen } from './screens/RelationshipsScreen';
import {
  HomeMaintenanceScreen,
  RemindersCalendarScreen,
} from './screens/CalendarMaintenanceScreens';
import {
  AiAssistantScreen,
  BudgetScreen,
  FoodWasteScreen,
  NutritionScreen,
  ReportsScreen,
} from './screens/AnalyticsToolsScreens';
import {
  FamilyProfilesScreen,
  PrintCenterScreen,
  SettingsScreen,
  SyncCenterScreen,
} from './screens/AdminPrintSettingsScreens';

const FamilyOSShell: React.FC = () => {
  const { launchStage, activeSpace, subScreen } = useFamilyOS();
  const [mobileNavOpen, setMobileNavOpen] = useState(false);

  if (launchStage === 'COVER') {
    return (
      <>
        <PeacefulCoverScreen />
        <UniversalModals />
      </>
    );
  }

  if (launchStage === 'AUTH_GATE') {
    return (
      <>
        <AuthOnboardingGate />
        <UniversalModals />
      </>
    );
  }

  const renderMainContent = () => {
    switch (subScreen) {
      case 'RECIPE_DETAIL':
        return <RecipeDetailScreen />;
      case 'COOKING_MODE':
        return <CookingModeScreen />;
      case 'NUTRITION':
        return <NutritionScreen />;
      case 'BUDGET':
        return <BudgetScreen />;
      case 'FOOD_WASTE':
        return <FoodWasteScreen />;
      case 'AI_ASSISTANT':
        return <AiAssistantScreen />;
      case 'FAMILY_PROFILES':
        return <FamilyProfilesScreen />;
      case 'REPORTS':
        return <ReportsScreen />;
      case 'REMINDERS_CALENDAR':
        return <RemindersCalendarScreen />;
      case 'SETTINGS':
        return <SettingsScreen />;
      case 'SYNC_CENTER':
        return <SyncCenterScreen />;
      case 'HOME_MAINTENANCE':
        return <HomeMaintenanceScreen />;
      case 'OUTFIT_PLANNER':
        return <OutfitStudioPanel />;
      case 'SPACE_WISHLIST':
        return <SpaceWishlistView space={activeSpace} />;
      case 'RELATIONSHIPS':
        return <RelationshipsScreen />;
      case 'PRINT_CENTER':
        return <PrintCenterScreen />;
      case 'NONE':
      default:
        switch (activeSpace) {
          case 'KITCHEN':
            return <KitchenWorkspace />;
          case 'CHORES':
            return <ChoresWorkspace />;
          case 'WARDROBE':
            return <WardrobeWorkspace />;
          case 'BODY_CARE':
            return <BodyCareWorkspace />;
          case 'LIBRARY_GROWTH':
            return <LibraryGrowthWorkspace />;
          default:
            return <KitchenWorkspace />;
        }
    }
  };

  return (
    <div className="min-h-screen flex bg-transparent text-[var(--text-primary)]">
      <FamilyOSRoyalIndigoSidebar
        mobileOpen={mobileNavOpen}
        onCloseMobile={() => setMobileNavOpen(false)}
      />
      <div className="flex-1 min-w-0 flex flex-col">
        <FamilyOSTopBar onOpenMobileNav={() => setMobileNavOpen(true)} />
        {subScreen === 'NONE' && <SpaceTabBar />}
        <main className="flex-1 p-4 sm:p-6 max-w-7xl w-full mx-auto">
          {renderMainContent()}
        </main>
      </div>
      <UniversalModals />
    </div>
  );
};

export const App: React.FC = () => {
  return (
    <FamilyOSProvider>
      <FamilyOSShell />
    </FamilyOSProvider>
  );
};

export default App;
