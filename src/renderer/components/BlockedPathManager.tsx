import React, { useState } from 'react';
import { Card, List, Button, Input, Space, Typography, message, Popconfirm, Alert } from 'antd';
import { PlusOutlined, DeleteOutlined, FolderOpenOutlined, CheckCircleOutlined, CloseCircleOutlined } from '@ant-design/icons';
import { useTranslation } from 'react-i18next';
import { IPC_CHANNELS } from '@shared/constants';

const { Text, Paragraph } = Typography;
const { ipcRenderer } = window.require('electron');
const fs = window.require('fs');
const path = window.require('path');

interface BlockedPathManagerProps {
  blockedPaths: string[];
  onChange: (blockedPaths: string[]) => void;
}

const BlockedPathManager: React.FC<BlockedPathManagerProps> = ({ blockedPaths = [], onChange }) => {
  const { t } = useTranslation();
  const [newBlockedPath, setNewBlockedPath] = useState('');
  const safeBlockedPaths = blockedPaths || [];

  const validatePath = (pathToValidate: string): boolean => {
    try {
      const normalizedPath = path.resolve(pathToValidate);
      return fs.existsSync(normalizedPath);
    } catch {
      return false;
    }
  };

  const handleAddBlockedPath = () => {
    if (!newBlockedPath.trim()) {
      message.warning(t('mcp.blockedPathInputPlaceholder'));
      return;
    }

    const normalizedPath = path.resolve(newBlockedPath);
    if (!validatePath(normalizedPath)) {
      message.error(t('mcp.blockedPathInvalid'));
      return;
    }

    if (safeBlockedPaths.includes(normalizedPath)) {
      message.warning(t('mcp.blockedPathExists'));
      return;
    }

    onChange([...safeBlockedPaths, normalizedPath]);
    setNewBlockedPath('');
    message.success(t('mcp.blockedPathAdded'));
  };

  const handleBrowseFolder = async () => {
    try {
      const result = await ipcRenderer.invoke(IPC_CHANNELS.SELECT_FOLDER);
      if (!result.canceled && result.filePaths.length > 0) {
        setNewBlockedPath(result.filePaths[0]);
      }
    } catch {
      message.error(t('mcp.blockedPathInvalid'));
    }
  };

  const handleRemoveBlockedPath = (blockedPath: string) => {
    onChange(safeBlockedPaths.filter(item => item !== blockedPath));
    message.success(t('mcp.blockedPathRemoved'));
  };

  return (
    <Card title={t('mcp.blockedPaths')}>
      <Space direction="vertical" style={{ width: '100%' }} size="large">
        <Alert
          message={t('mcp.blockedPathsSecurity')}
          description={t('mcp.blockedPathsSecurityDesc')}
          type="warning"
          showIcon
        />

        <List
          dataSource={safeBlockedPaths}
          renderItem={(blockedPath) => {
            const isValid = validatePath(blockedPath);
            return (
              <List.Item
                actions={[
                  <Popconfirm
                    key={`remove-${blockedPath}`}
                    title={t('mcp.confirmRemoveBlockedPath')}
                    onConfirm={() => handleRemoveBlockedPath(blockedPath)}
                    okText={t('common.ok')}
                    cancelText={t('common.cancel')}
                  >
                    <Button type="text" danger icon={<DeleteOutlined />} size="small">
                      {t('mcp.removeBlockedPath')}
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
                      {blockedPath}
                    </Text>
                  }
                  description={isValid ? t('mcp.blockedPathValid') : t('mcp.blockedPathInvalid')}
                />
              </List.Item>
            );
          }}
          locale={{ emptyText: t('mcp.blockedPathsEmpty') }}
        />

        <Space.Compact style={{ width: '100%' }}>
          <Input
            placeholder={t('mcp.blockedPathInputPlaceholder')}
            value={newBlockedPath}
            onChange={(event) => setNewBlockedPath(event.target.value)}
            onPressEnter={handleAddBlockedPath}
          />
          <Button icon={<FolderOpenOutlined />} onClick={handleBrowseFolder}>
            {t('mcp.browseFolder')}
          </Button>
          <Button type="primary" danger icon={<PlusOutlined />} onClick={handleAddBlockedPath}>
            {t('mcp.addBlockedPath')}
          </Button>
        </Space.Compact>

        <Paragraph type="secondary" style={{ margin: 0 }}>
          <strong>{t('mcp.blockedPathsHelp')}</strong>
        </Paragraph>
      </Space>
    </Card>
  );
};

export default BlockedPathManager;
