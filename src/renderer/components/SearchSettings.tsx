import React, { useState } from 'react';
import { Form, Slider, Tag, Input, Button, Space, Card } from 'antd';
import { PlusOutlined } from '@ant-design/icons';
import { useTranslation } from 'react-i18next';
import { SearchConfig } from '@shared/config';
import { MAX_CONCURRENCY } from '@shared/constants';

interface SearchSettingsProps {
  config: SearchConfig;
  onChange: (config: SearchConfig) => void;
}

const SearchSettings: React.FC<SearchSettingsProps> = ({ config, onChange }) => {
  const { t } = useTranslation();
  const [newFileType, setNewFileType] = useState('');
  const [newIgnoreDir, setNewIgnoreDir] = useState('');

  const handleConcurrencyChange = (value: number) => {
    onChange({ ...config, maxConcurrency: value });
  };

  const concurrencyLabel = config.maxConcurrency > 0
    ? String(config.maxConcurrency)
    : t('search.auto');

  const handleAddFileType = (type: 'include' | 'exclude') => {
    if (!newFileType) return;

    const newFileTypes = { ...config.fileTypes };
    if (type === 'include') {
      newFileTypes.include = [...newFileTypes.include, newFileType];
    } else {
      newFileTypes.exclude = [...newFileTypes.exclude, newFileType];
    }

    onChange({ ...config, fileTypes: newFileTypes });
    setNewFileType('');
  };

  const handleRemoveFileType = (type: 'include' | 'exclude', value: string) => {
    const newFileTypes = { ...config.fileTypes };
    if (type === 'include') {
      newFileTypes.include = newFileTypes.include.filter((item) => item !== value);
    } else {
      newFileTypes.exclude = newFileTypes.exclude.filter((item) => item !== value);
    }
    onChange({ ...config, fileTypes: newFileTypes });
  };

  const handleAddIgnoreDir = () => {
    if (!newIgnoreDir) return;
    onChange({
      ...config,
      ignoreDirs: [...config.ignoreDirs, newIgnoreDir],
    });
    setNewIgnoreDir('');
  };

  const handleRemoveIgnoreDir = (dir: string) => {
    onChange({
      ...config,
      ignoreDirs: config.ignoreDirs.filter((item) => item !== dir),
    });
  };

  return (
    <Space direction="vertical" size="large" style={{ width: '100%' }}>
      <Card title={t('search.concurrencyCard')}>
        <Form layout="vertical">
          <Form.Item
            label={t('search.concurrencyLabel', { value: concurrencyLabel })}
            help={t('search.concurrencyHelp')}
          >
            <Slider
              min={0}
              max={MAX_CONCURRENCY}
              value={config.maxConcurrency}
              onChange={handleConcurrencyChange}
              marks={{
                0: t('search.auto'),
                1: '1',
                4: '4',
                8: '8',
                16: '16',
              }}
            />
          </Form.Item>
        </Form>
      </Card>

      <Card title={t('search.includeCard')}>
        <Space direction="vertical" style={{ width: '100%' }}>
          <Space wrap>
            {config.fileTypes.include.map((type) => (
              <Tag key={type} closable onClose={() => handleRemoveFileType('include', type)}>
                {type}
              </Tag>
            ))}
          </Space>
          <Space.Compact style={{ width: '100%' }}>
            <Input
              placeholder={t('search.includePlaceholder')}
              value={newFileType}
              onChange={(event) => setNewFileType(event.target.value)}
              onPressEnter={() => handleAddFileType('include')}
            />
            <Button
              type="primary"
              icon={<PlusOutlined />}
              onClick={() => handleAddFileType('include')}
            >
              {t('common.add')}
            </Button>
          </Space.Compact>
        </Space>
      </Card>

      <Card title={t('search.excludeCard')}>
        <Space direction="vertical" style={{ width: '100%' }}>
          <Space wrap>
            {config.fileTypes.exclude.map((type) => (
              <Tag
                key={type}
                closable
                onClose={() => handleRemoveFileType('exclude', type)}
                color="red"
              >
                {type}
              </Tag>
            ))}
          </Space>
          <Space.Compact style={{ width: '100%' }}>
            <Input
              placeholder={t('search.excludePlaceholder')}
              value={newFileType}
              onChange={(event) => setNewFileType(event.target.value)}
              onPressEnter={() => handleAddFileType('exclude')}
            />
            <Button
              type="primary"
              icon={<PlusOutlined />}
              onClick={() => handleAddFileType('exclude')}
            >
              {t('common.add')}
            </Button>
          </Space.Compact>
        </Space>
      </Card>

      <Card title={t('search.ignoreCard')}>
        <Space direction="vertical" style={{ width: '100%' }}>
          <Space wrap>
            {config.ignoreDirs.map((dir) => (
              <Tag key={dir} closable onClose={() => handleRemoveIgnoreDir(dir)} color="orange">
                {dir}
              </Tag>
            ))}
          </Space>
          <Space.Compact style={{ width: '100%' }}>
            <Input
              placeholder={t('search.ignorePlaceholder')}
              value={newIgnoreDir}
              onChange={(event) => setNewIgnoreDir(event.target.value)}
              onPressEnter={handleAddIgnoreDir}
            />
            <Button type="primary" icon={<PlusOutlined />} onClick={handleAddIgnoreDir}>
              {t('common.add')}
            </Button>
          </Space.Compact>
        </Space>
      </Card>
    </Space>
  );
};

export default SearchSettings;
