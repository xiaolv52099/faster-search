import React, { useState, useEffect } from 'react';
import { Form, Switch, Card, Space, Select } from 'antd';
import { useTranslation } from 'react-i18next';
import { SystemConfig } from '@shared/config';
import { IPC_CHANNELS } from '@shared/constants';

const { ipcRenderer } = window.require('electron');

interface SystemSettingsProps {
  config: SystemConfig;
  onChange: (config: SystemConfig) => void;
}

const SystemSettings: React.FC<SystemSettingsProps> = ({ config, onChange }) => {
  const { t } = useTranslation();
  const [autoLaunchEnabled, setAutoLaunchEnabled] = useState(false);
  const [loading, setLoading] = useState(false);

  useEffect(() => {
    void checkAutoLaunchStatus();
  }, []);

  const checkAutoLaunchStatus = async () => {
    try {
      const enabled = await ipcRenderer.invoke(IPC_CHANNELS.GET_AUTO_LAUNCH_STATUS);
      setAutoLaunchEnabled(enabled);
    } catch (error) {
      console.error('Failed to check auto-launch status:', error);
    }
  };

  const handleAutoLaunchToggle = async () => {
    setLoading(true);
    try {
      const enabled = await ipcRenderer.invoke(IPC_CHANNELS.TOGGLE_AUTO_LAUNCH);
      setAutoLaunchEnabled(enabled);
      onChange({ ...config, autoLaunch: enabled });
    } catch (error) {
      console.error('Failed to toggle auto-launch:', error);
    } finally {
      setLoading(false);
    }
  };

  const handleMinimizeToTrayToggle = (checked: boolean) => {
    onChange({ ...config, minimizeToTray: checked });
  };

  const handleCloseToTrayToggle = (checked: boolean) => {
    onChange({ ...config, closeToTray: checked });
  };

  const handleLanguageChange = (language: 'zh-CN' | 'en-US') => {
    onChange({ ...config, language });
  };

  return (
    <Space direction="vertical" size="large" style={{ width: '100%' }}>
      <Card title={t('system.title')}>
        <Form layout="vertical">
          <Form.Item
            label={t('system.language')}
            help={t('system.languageHelp')}
            className="language-form-item"
          >
            <Select
              value={config.language}
              onChange={handleLanguageChange}
              className="language-select"
              popupClassName="language-select-popup"
              style={{ width: 220 }}
              options={[
                { value: 'zh-CN', label: '简体中文' },
                { value: 'en-US', label: 'English' },
              ]}
            />
          </Form.Item>
        </Form>
      </Card>

      <Card title={t('system.autoLaunch')}>
        <Form layout="vertical">
          <Form.Item label={t('system.autoLaunch')} help={t('system.autoLaunchHelp')}>
            <Switch
              checked={autoLaunchEnabled}
              onChange={handleAutoLaunchToggle}
              loading={loading}
            />
          </Form.Item>
        </Form>
      </Card>

      <Card title={t('system.minimizeToTray')}>
        <Form layout="vertical">
          <Form.Item label={t('system.minimizeToTray')} help={t('system.minimizeToTrayHelp')}>
            <Switch
              checked={config.minimizeToTray}
              onChange={handleMinimizeToTrayToggle}
            />
          </Form.Item>

          <Form.Item label={t('system.closeToTray')} help={t('system.closeToTrayHelp')}>
            <Switch
              checked={config.closeToTray}
              onChange={handleCloseToTrayToggle}
            />
          </Form.Item>
        </Form>
      </Card>
    </Space>
  );
};

export default SystemSettings;
