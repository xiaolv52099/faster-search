import React, { useState, useEffect } from 'react';
import { ConfigProvider, Layout, Tabs, theme, Typography } from 'antd';
import { useTranslation } from 'react-i18next';
import zhCN from 'antd/locale/zh_CN';
import enUS from 'antd/locale/en_US';
import SearchSettings from './components/SearchSettings';
import SystemSettings from './components/SystemSettings';
import MCPSettings from './components/MCPSettings';
import { AppConfig } from '@shared/config';
import { IPC_CHANNELS } from '@shared/constants';
import './i18n';

const { Content } = Layout;
const { Text } = Typography;
const { ipcRenderer } = window.require('electron');

function App() {
  const { t, i18n } = useTranslation();
  const [config, setConfig] = useState<AppConfig | null>(null);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    void loadConfig();
  }, []);

  const loadConfig = async () => {
    try {
      const cfg = await ipcRenderer.invoke(IPC_CHANNELS.GET_CONFIG);
      setConfig(cfg);
      if (cfg.system.language) {
        i18n.changeLanguage(cfg.system.language);
      }
    } catch (error) {
      console.error('Failed to load config:', error);
    } finally {
      setLoading(false);
    }
  };

  const handleConfigChange = async (newConfig: Partial<AppConfig>) => {
    try {
      const updated = await ipcRenderer.invoke(IPC_CHANNELS.SET_CONFIG, newConfig);
      setConfig(updated);
      if (newConfig.system?.language) {
        i18n.changeLanguage(newConfig.system.language);
      }
    } catch (error) {
      console.error('Failed to update config:', error);
    }
  };

  if (loading || !config) {
    return (
      <div className="app-shell loading-shell">
        <div className="loading-card">
          <div className="loading-orb" />
          <Text>{t('app.loading')}</Text>
        </div>
      </div>
    );
  }

  const antdLocale = config.system.language === 'zh-CN' ? zhCN : enUS;

  const items = [
    {
      key: 'system',
      label: t('tabs.system'),
      children: (
        <SystemSettings
          config={config.system}
          onChange={(systemConfig) => handleConfigChange({ system: systemConfig })}
        />
      ),
    },
    {
      key: 'search',
      label: t('tabs.search'),
      children: (
        <SearchSettings
          config={config.search}
          onChange={(searchConfig) => handleConfigChange({ search: searchConfig })}
        />
      ),
    },
    {
      key: 'mcp',
      label: t('tabs.mcp'),
      children: (
        <MCPSettings
          config={config.mcp}
          onChange={(mcpConfig) => handleConfigChange({ mcp: mcpConfig })}
        />
      ),
    },
  ];

  return (
    <ConfigProvider
      locale={antdLocale}
      theme={{
        algorithm: theme.defaultAlgorithm,
        token: {
          colorPrimary: '#111111',
          colorInfo: '#111111',
          borderRadius: 18,
          fontFamily: '"Segoe UI", "Helvetica Neue", Arial, sans-serif',
          colorBgLayout: '#f5f3ee',
          colorBgContainer: '#fbfaf7',
          colorBorder: 'rgba(17, 17, 17, 0.08)',
        },
        components: {
          Card: {
            borderRadiusLG: 22,
          },
          Tabs: {
            itemActiveColor: '#111111',
            itemColor: 'rgba(17, 17, 17, 0.55)',
            itemHoverColor: '#111111',
            inkBarColor: 'transparent',
          },
          Input: {
            borderRadius: 14,
          },
          InputNumber: {
            borderRadius: 14,
          },
          Select: {
            borderRadius: 14,
          },
          Button: {
            borderRadius: 14,
          },
        },
      }}
    >
      <Layout className="app-shell">
        <Content className="app-content">
          <div className="page-frame">
            <Tabs className="settings-tabs" items={items} />
          </div>
        </Content>
      </Layout>
    </ConfigProvider>
  );
}

export default App;
