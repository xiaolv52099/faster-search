import React, { useState, useEffect } from 'react';
import { Form, Switch, InputNumber, Card, Space, Badge, Typography, Alert, Button, message } from 'antd';
import { useTranslation } from 'react-i18next';
import { MCPConfig } from '@shared/config';
import { IPC_CHANNELS } from '@shared/constants';
import WorkspaceManager from './WorkspaceManager';
import BlockedPathManager from './BlockedPathManager';

const { Text, Paragraph } = Typography;
const { ipcRenderer, clipboard } = window.require('electron');

interface MCPSettingsProps {
  config: MCPConfig;
  onChange: (config: MCPConfig) => void;
}

interface MCPStatus {
  running: boolean;
  configuredPort: number;
  actualPort: number;
  portInUse: boolean;
}

interface MCPIntegrationConfig {
  command: string;
  args: string[];
  cwd?: string;
}

const MCPSettings: React.FC<MCPSettingsProps> = ({ config, onChange }) => {
  const { t } = useTranslation();
  const [mcpStatus, setMcpStatus] = useState<MCPStatus>({
    running: false,
    configuredPort: 3000,
    actualPort: 3000,
    portInUse: false,
  });
  const [integrationConfig, setIntegrationConfig] = useState<MCPIntegrationConfig>({
    command: 'path/to/FasterSearch.exe',
    args: ['--mcp-server'],
    cwd: '',
  });
  const [loading, setLoading] = useState(false);
  const collaborationPromptLines = t('mcp.collaborationPrompt.content', { returnObjects: true }) as string[];
  const collaborationPrompt = collaborationPromptLines.join('\n');

  useEffect(() => {
    void checkMCPStatus();
    void loadIntegrationConfig();
  }, []);

  const checkMCPStatus = async () => {
    try {
      const status = await ipcRenderer.invoke(IPC_CHANNELS.GET_MCP_STATUS);
      setMcpStatus(status);
    } catch (error) {
      console.error('Failed to check MCP status:', error);
    }
  };

  const loadIntegrationConfig = async () => {
    try {
      const detected = await ipcRenderer.invoke(IPC_CHANNELS.GET_MCP_INTEGRATION_CONFIG);
      setIntegrationConfig(detected);
    } catch (error) {
      console.error('Failed to load MCP integration config:', error);
    }
  };

  const handleToggleMCP = async (checked: boolean) => {
    setLoading(true);
    try {
      if (checked) {
        const status = await ipcRenderer.invoke(IPC_CHANNELS.START_MCP_SERVER);
        setMcpStatus(status);
      } else {
        const status = await ipcRenderer.invoke(IPC_CHANNELS.STOP_MCP_SERVER);
        setMcpStatus(status);
      }
      onChange({ ...config, enabled: checked });
    } catch (error) {
      console.error('Failed to toggle MCP server:', error);
    } finally {
      setLoading(false);
    }
  };

  const handlePortChange = (value: number | null) => {
    if (value && value >= 1024 && value <= 65535) {
      onChange({ ...config, port: value });
    }
  };

  const handleCopyCollaborationPrompt = async () => {
    try {
      clipboard.writeText(collaborationPrompt);
      message.success(t('common.copied'));
    } catch (error) {
      console.error('Failed to copy collaboration prompt:', error);
      message.error(t('mcp.collaborationPrompt.copyFailed'));
    }
  };

  return (
    <Space direction="vertical" size="large" style={{ width: '100%' }}>
      <WorkspaceManager
        workspaces={config.allowedWorkspaces || []}
        onChange={(allowedWorkspaces) => onChange({ ...config, allowedWorkspaces })}
      />

      <BlockedPathManager
        blockedPaths={config.blockedPaths || []}
        onChange={(blockedPaths) => onChange({ ...config, blockedPaths })}
      />

      <Card
        title={(
          <Space>
            {t('mcp.status')}
            <Badge
              status={mcpStatus.running ? 'success' : 'default'}
              text={mcpStatus.running ? t('mcp.running') : t('mcp.stopped')}
            />
          </Space>
        )}
      >
        <Form layout="vertical">
          <Form.Item label={t('mcp.enable')} help={t('mcp.enableHelp')}>
            <Switch
              checked={config.enabled}
              onChange={handleToggleMCP}
              loading={loading}
            />
          </Form.Item>

          <Form.Item label={t('mcp.port')} help={t('mcp.portHelp')}>
            <Space direction="vertical" style={{ width: '100%' }}>
              <InputNumber
                min={1024}
                max={65535}
                value={config.port}
                onChange={handlePortChange}
                disabled={mcpStatus.running}
                style={{ width: 200 }}
              />
              {mcpStatus.running && (
                <Space direction="vertical" size="small">
                  <Text type="secondary">
                    {t('mcp.configuredPort')}: {mcpStatus.configuredPort}
                  </Text>
                  <Text type="secondary">
                    {t('mcp.actualPort')}: {mcpStatus.actualPort}
                  </Text>
                  {mcpStatus.portInUse && (
                    <Alert
                      message={t('mcp.portInUse')}
                      type="warning"
                      showIcon
                      style={{ marginTop: 8 }}
                    />
                  )}
                </Space>
              )}
            </Space>
          </Form.Item>
        </Form>
      </Card>

      <Card title={t('mcp.integrationGuide')}>
        <Space direction="vertical" style={{ width: '100%' }}>
          <Paragraph>
            {t('mcp.integrationGuideDesc')}
            <Text code>claude_desktop_config.json</Text>:
          </Paragraph>
          <pre style={{ background: '#f5f5f5', padding: '12px', borderRadius: '4px', overflow: 'auto' }}>
{`{
  "mcpServers": {
    "faster-search": {
      "command": ${JSON.stringify(integrationConfig.command)},
      "args": ${JSON.stringify(integrationConfig.args)}${integrationConfig.cwd ? `,
      "cwd": ${JSON.stringify(integrationConfig.cwd)}` : ''}
    }
  }
}`}
          </pre>
          <Paragraph type="secondary">
            {t('mcp.integrationGuideNote')}
          </Paragraph>
        </Space>
      </Card>

      <Card title={t('mcp.availableTools')}>
        <Space direction="vertical">
          <Text className="tool-name">check_path_access</Text>
          <Text type="secondary">{t('mcp.toolCheckPathAccess')}</Text>

          <Text className="tool-name">search_content</Text>
          <Text type="secondary">{t('mcp.toolSearchContent')}</Text>

          <Text className="tool-name">search_content_in_files</Text>
          <Text type="secondary">{t('mcp.toolSearchContentInFiles')}</Text>

          <Text className="tool-name">search_files</Text>
          <Text type="secondary">{t('mcp.toolSearchFiles')}</Text>

          <Text className="tool-name">concurrent_search</Text>
          <Text type="secondary">{t('mcp.toolConcurrentSearch')}</Text>

          <Text className="tool-name">preview_replace_content</Text>
          <Text type="secondary">{t('mcp.toolPreviewReplaceContent')}</Text>

          <Text className="tool-name">replace_content</Text>
          <Text type="secondary">{t('mcp.toolReplaceContent')}</Text>

          <Text className="tool-name">replace_content_in_files</Text>
          <Text type="secondary">{t('mcp.toolReplaceContentInFiles')}</Text>

          <Text className="tool-name">undo_last_replace</Text>
          <Text type="secondary">{t('mcp.toolUndoLastReplace')}</Text>
        </Space>
      </Card>

      <Card
        title={t('mcp.collaborationPrompt.title')}
        extra={(
          <Button type="primary" onClick={handleCopyCollaborationPrompt}>
            {t('common.copy')}
          </Button>
        )}
      >
        <Space direction="vertical" style={{ width: '100%' }}>
          <Paragraph type="secondary">
            {t('mcp.collaborationPrompt.description')}
          </Paragraph>
          <pre style={{ background: '#f5f5f5', padding: '12px', borderRadius: '4px', overflow: 'auto', whiteSpace: 'pre-wrap' }}>
            {collaborationPrompt}
          </pre>
        </Space>
      </Card>
    </Space>
  );
};

export default MCPSettings;
