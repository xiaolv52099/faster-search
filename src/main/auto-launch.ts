import AutoLaunch from 'auto-launch';
import { APP_NAME } from '@shared/constants';

export class AutoLaunchManager {
  private autoLauncher: AutoLaunch;

  constructor(appPath: string) {
    this.autoLauncher = new AutoLaunch({
      name: APP_NAME,
      path: appPath,
    });
  }

  async enable(): Promise<void> {
    const isEnabled = await this.isEnabled();
    if (!isEnabled) {
      await this.autoLauncher.enable();
    }
  }

  async disable(): Promise<void> {
    const isEnabled = await this.isEnabled();
    if (isEnabled) {
      await this.autoLauncher.disable();
    }
  }

  async isEnabled(): Promise<boolean> {
    return this.autoLauncher.isEnabled();
  }

  async toggle(): Promise<boolean> {
    const isEnabled = await this.isEnabled();
    if (isEnabled) {
      await this.disable();
      return false;
    } else {
      await this.enable();
      return true;
    }
  }
}
