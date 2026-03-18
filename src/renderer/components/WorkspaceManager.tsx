import React, { useState } from 'react';
import { Card, List, Button, Input, Space, Typography, message, Popconfirm, Alert } from 'antd';
import { PlusOutlined, DeleteOutlined, FolderOpenOutlined, CheckCircleOutlined, CloseCircleOutlined } from '@ant-design/icons';
import { useTranslation } from 'react-i18next';
import { IPC_CHANNELS } from '@shared/constants';

const { Text, Paragraph } = Typography;
const { ipcRenderer } = window.require('electron');
const fs = window.require('fs');
const path = window.require('path');

interface WorkspaceManagerProps {
  workspaces: string[];
  onChange: (workspaces: string[]) => void;
}

const WorkspaceManager: React.FC<WorkspaceManagerProps> = ({ workspaces = [], onChange }) => {
  const { t } = useTranslation();
  const [newWorkspace, setNewWorkspace] = useState('');
  const safeWorkspaces = workspaces || [];

  const validatePath = (pathToValidate: string): boolean => {
    try {
      const normalizedPath = path.resolve(pathToValidate);
      return fs.existsSync(normalizedPath) && fs.statSync(normalizedPath).isDirectory();
    } catch {
      return false;
    }
  };

  const handleAddWorkspace = () => {
    if (!newWorkspace.trim()) {
      message.warning(t('mcp.workspaceInputPlaceholder'));
      return;
    }

    const normalizedPath = path.resolve(newWorkspace);
    if (!validatePath(normalizedPath)) {
      message.error(t('mcp.workspaceInvalid'));
      return;
    }

    if (safeWorkspaces.includes(normalizedPath)) {
      message.warning(t('mcp.workspaceExists'));
      return;
    }

    onChange([...safeWorkspaces, normalizedPath]);
    setNewWorkspace('');
    message.success(t('mcp.workspaceAdded'));
  };

  const handleBrowseFolder = async () => {
    try {
      const result = await ipcRenderer.invoke(IPC_CHANNELS.SELECT_FOLDER);
      if (!result.canceled && result.filePaths.length > 0) {
        setNewWorkspace(result.filePaths[0]);
      }
    } catch {
      message.error(t('mcp.workspaceInvalid'));
    }
  };

  const handleRemoveWorkspace = (workspace: string) => {
    onChange(safeWorkspaces.filter(item => item !== workspace));
    message.success(t('mcp.workspaceRemoved'));
  };

  return (
    <Card title={t('mcp.workspaces')}>
      <Space direction="vertical" style={{ width: '100%' }} size="large">
        <Alert
          message={t('mcp.workspacesSecurity')}
          description={t('mcp.workspacesSecurityDesc')}
          type="info"
          showIcon
        />

        {safeWorkspaces.length === 0 && (
          <Alert
            message={t('mcp.workspacesEmpty')}
            description={t('mcp.workspacesEmptyDesc')}
            type="warning"
            showIcon
          />
        )}

        <List
          dataSource={safeWorkspaces}
          renderItem={(workspace) => {
            const isValid = validatePath(workspace);
            return (
              <List.Item
                actions={[
                  <Popconfirm
                    key={`remove-${workspace}`}
                    title={t('mcp.confirmRemove')}
                    onConfirm={() => handleRemoveWorkspace(workspace)}
                    okText={t('common.ok')}
                    cancelText={t('common.cancel')}
                  >
                    <Button type="text" danger icon={<DeleteOutlined />} size="small">
                      {t('mcp.removeWorkspace')}
                    </Button>
                  </Popconfirm>,
                ]}
              >
                <List.Item.Meta
                  avatar={
                    isValid ? (
                      <CheckCircleOutlined style={{ color: '#52c41a', fontSize: 20 }} />
                    ) : (
                      <CloseCircleOutlined style={{ color: '#ff4d4f', fontSize: 20 }} />
                    )
                  }
                  title={
                    <Text code copyable style={{ color: isValid ? 'inherit' : '#ff4d4f' }}>
                      {workspace}
                    </Text>
                  }
                  description={isValid ? t('mcp.workspaceValid') : t('mcp.workspaceInvalid')}
                />
              </List.Item>
            );
          }}
          locale={{ emptyText: t('mcp.workspacesEmpty') }}
        />

        <Space.Compact style={{ width: '100%' }}>
          <Input
            placeholder={t('mcp.workspaceInputPlaceholder')}
            value={newWorkspace}
            onChange={(event) => setNewWorkspace(event.target.value)}
            onPressEnter={handleAddWorkspace}
          />
          <Button icon={<FolderOpenOutlined />} onClick={handleBrowseFolder}>
            {t('mcp.browseFolder')}
          </Button>
          <Button type="primary" icon={<PlusOutlined />} onClick={handleAddWorkspace}>
            {t('mcp.addWorkspace')}
          </Button>
        </Space.Compact>

        <Paragraph type="secondary" style={{ margin: 0 }}>
          <strong>{t('mcp.workspacesHelp')}</strong>
        </Paragraph>
      </Space>
    </Card>
  );
};

export default WorkspaceManager;
